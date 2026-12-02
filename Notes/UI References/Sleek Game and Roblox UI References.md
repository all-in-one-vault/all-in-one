---
created: 2026-11-30
updated: 2026-11-30
tags: [ui-reference, game-ui, roblox, hud, menus, mobile-game]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "58 reference images of clean, premium-looking game UI: mobile game menus, shops, collections and HUDs (Pokémon TCG Pocket, Balatro, Mini Metro, Royal Match, Archero 2), stylish PC menus (Persona 5 Royal, Metaphor: ReFantazio, Hades II, Marathon) and Roblox UIs (official Laser Tag sample, Jailbreak, Frontlines, DevForum designer work), each with a spec and Roblox/Godot/Unity rebuild hints."
use-when: ["making a game or Roblox experience look premium instead of cluttered", "designing a HUD that keeps the centre of the screen clear", "building a shop, pack opening, collection or pick-1-of-3 upgrade screen", "styling menus with a strong identity (editorial, comic, sci-fi, glass)", "laying out a mobile Roblox HUD around the thumbstick and jump zones"]
stack: [roblox, luau, godot, unity]
level: intermediate
verified: 2026-11-30
---

# Sleek Game and Roblox UI References

Game interfaces chosen because they look **finished and calm**, not because they are popular: few elements on screen, a strict palette, a clear hierarchy and one strong identity idea per game. This note adds to [[Mobile Game UI References]], [[Game HUD References]], [[Game Menus Shops and Inventory References]] and [[Roblox UI References]], and avoids the screens already covered there (Clash Royale, Brawl Stars, Genshin, Hades I, Doom, Overwatch, Apex, Valorant, Fortnite, cartoon simulator packs). Part of [[UI References MOC]].

Sources: App Store and Steam store screenshots (official, published by each developer), Roblox experience thumbnails, Roblox Creator Docs (the official **Laser Tag** UI curriculum), and portfolio posts on the Roblox DevForum. Store screenshots are marketing images, so some include captions or character art around the real UI; the specs describe the UI itself. Each spec ends with **Rebuild** hints for Roblox (Luau, `ScreenGui`), Godot 4 or Unity.

> [!summary] TL;DR
> - **Premium = restraint.** Monument Valley shows one ring button; Death Stranding's race HUD has no panels at all; Frontlines puts tiny white text in corners. Remove panels before adding effects.
> - **One identity idea, applied everywhere.** Persona's tilted black/white/red shapes, Metaphor's giant cropped serif titles, Balatro's pixel font + CRT, Hi-Fi Rush's beat pulse, Marathon's acid-lime mono labels. Pick one idea and run it through every screen.
> - **Corners for status, centre for play, edges for controls.** Every good HUD here keeps the centre clear; on Roblox mobile, the bottom-left quarter (thumbstick) and bottom-right (jump) are reserved.
> - **Choices are big, few and explained:** pick 1 of 3 (Archero 2), 1 of 2 (Mini Metro), x1 / x10 summon with visible pity, shop of 4–6 items + 2 buttons (Balatro). Rarity is shown by colour, beam and label together.
> - **Light glassy chrome flatters loud art** (Pokémon TCG Pocket); **dark neutral chrome flatters posters and 3D models** (DevForum loadout screen). Never put loud chrome next to loud art.
> - **Roblox can look AAA** with the same rules: consistent type family, tiny uppercase labels, `UIStroke` 1px instead of thick outlines, safe-area insets, `UIScale` for devices.

## Use this note when
- A game or Roblox experience works but looks cluttered or "default", and you want proven calmer layouts.
- You are building a specific screen: pack opening, collection grid, upgrade choice, loadout/skins, settings, save slots, objective banner, mobile HUD.
- You want a stylised menu system (editorial serif, comic, retro OS, glass) and need specs to copy the structure.
- Read instead: [[Roblox UI References]] for cartoon simulator frames and buttons; [[Game HUD References]] and [[Game Menus Shops and Inventory References]] for big PC/console titles; [[Game UI Types and HUD Design]] and [[Game Menus Inventory Shop and Onboarding]] for the theory; [[Game UI Implementation in Engines]] and [[UI Development]] for engine how-to; [[Monetisation Policy, Safety and Age Rules]] before building any paid random item.

## Mobile games: home, collection and customisation

Out-of-match screens where premium games spend their polish.

*(Screenshot `sleek-game-and-roblox-ui-references-01-royal-match-home-with-level-and-tasks-buttons.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/06/8b/2a/068b2a83-9836-32fd-582c-be7b71e92c42/8a9faf28-7d4a-4fda-b041-58bb23805549_dining_room.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Royal Match — home / meta screen
> **What:** Royal Match (Dream Games) home: decorated castle room, currency bar, two huge buttons (Level 180, Tasks), 5-tab bottom bar.
> **Layout:** Top row of 3 resource pills (coins 2000 with "+", lives 5 "Full", stars 10). Room art fills the middle. Two equal big buttons near the bottom (green "Level 180", orange "Tasks"). Tab bar: 5 icon tabs, centre "Home" raised with a castle icon on a lighter tile.
> **Palette:** `#5DBB2F` green button, `#F7A321` orange button, `#1F6FD1` tab bar blue, `#FFD447` gold coin, `#E8403A` heart.
> **Type:** Heavy rounded (Lilita One-like) with dark outline and inner bevel.
> **Components:** Glossy 3D buttons (top highlight, bottom shadow, 2px dark outline), resource pills with icon overlapping the left edge.
> **Why it works:** Polished casual: it's busy in art, but there are only two actions and they are the biggest things on screen.
> **Rebuild:** Roblox: button = `ImageButton` 9-slice (`SliceCenter` Rect.new(24,24,40,40)) + `UIGradient` top light, text with `UIStroke` 2px `#2C5E0E`; press: shrink to 0.95 over 0.06 s, back 0.12 s `Back` easing.

Source: [App Store: Royal Match](https://apps.apple.com/us/app/royal-match/id1482155847)

*(Screenshot `sleek-game-and-roblox-ui-references-02-archero-2-hero-stage-and-gear-inventory.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/8f/7e/9d/8f7e9d2d-351d-5d26-aadf-297bc58e61c8/4.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Archero 2 — heroes on a stage + gear grid
> **What:** Hero showcase on a tiered stage, then tabs (Characters, Gear, Runes) and a gear inventory grid.
> **Layout:** Top bar: avatar + name + power "18.2K", energy "545/30", gold "33.8K", gems "2380". Stage with 6 chibi heroes on pedestals. Tabs bar (selected gold tab raised). Filter "By Quality" + "Blacksmith" yellow pills. 5-column grid of gear tiles with big star numbers.
> **Palette:** `#2B2066` navy-purple, `#FFC93C` selected tab / pills, `#8E1C4F` epic tile magenta (est.), `#2FCB6B` energy green.
> **Type:** Rounded heavy with outline.
> **Components:** Raised active tab, quality-coloured tiles, resource pills with "+".
> **Why it works:** Heroes as collectible figures on a stage = pride; inventory below is uniform tiles so it stays tidy.
> **Rebuild:** Roblox `UIGridLayout` (CellSize 0.18 scale, aspect 1) with `UIStroke` coloured by rarity; tabs as `TextButton`s with selected `Size` +6px Y and gold background.

Source: [App Store: Archero 2](https://apps.apple.com/us/app/archero-2/id6502820653)

*(Screenshot `sleek-game-and-roblox-ui-references-03-stumble-guys-customize-screen.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/26/a8/e0/26a8e064-a572-2d0c-25a2-200f15ddac52/STG-664070_New_Abilities_Screenshot_-_Gameplay_capture_static_005.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Stumble Guys — customise character
> **What:** Character customisation: avatar on a glowing disc, category icons left, equipped items right.
> **Layout:** Header tab "CUSTOMIZE" with a back arrow top-left. Left column: 3 category squares (outfit, emote, footsteps) with icons beside them. Right: top row of 5 owned item squares; right edge vertical stack of slots with count badges.
> **Palette:** `#3B2DD8` → `#6A4BFF` purple-blue gradient with light rays (est.), `#FFC83D` yellow item tiles, `#8C5CFF` purple tiles, `#FFFFFF` icons.
> **Type:** Heavy rounded italic for header.
> **Components:** Rarity-coloured square slots with corner badges, glowing platform under the avatar.
> **Why it works:** Avatar in the centre, choices on both sides; rarity is shown by tile colour, not text.
> **Rebuild:** Roblox: `ViewportFrame` with a `WorldModel` + character clone, rotate with `RunService.RenderStepped`; rays = `ImageLabel` with `Rotation` tween 0→360 over 20 s.

Source: [App Store: Stumble Guys](https://apps.apple.com/us/app/stumble-guys/id1541153375)

*(Screenshot `sleek-game-and-roblox-ui-references-04-love-and-deepspace-character-creator-with-sliders.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/56/da/57/56da57b3-b5fd-596f-aa50-664ef738725a/6.0_U5546_U5e97_U56fe1242x2208-7.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Love and Deepspace — character creator (voice and look)
> **What:** Infold's Love and Deepspace creator: big portrait card, glassy slider panel (voice pitch: High, Power, Nasal, Husky), grid of preset looks.
> **Layout:** Store frame: large frosted card with a portrait; a slider column on the left; 2x2 preset portraits overlap on the right. Serif caption at the bottom.
> **Palette:** `#0E1830` midnight background, `rgba(255,255,255,.65)` frosted panels, `#1C1C1C` slider thumbs, gold serif titles `#E8D3A2` (est.).
> **Type:** Elegant serif for headings (Cormorant-like), small sans labels.
> **Components:** Frosted glass cards, thin sliders, toggle "My Voice".
> **Why it works:** Luxury fashion-magazine look: serif + glass + lots of dark space.
> **Rebuild:** Unity UI Toolkit: `Slider` with custom USS (track 2px, thumb 14px round). Roblox: frosted look = `Frame` `BackgroundColor3` white, `BackgroundTransparency` 0.35 + `UIStroke` 1px white 0.5 (true blur only via `BlurEffect` on the whole screen).

Source: [App Store: Love and Deepspace](https://apps.apple.com/us/app/love-and-deepspace/id6443467666)

*(Screenshot `sleek-game-and-roblox-ui-references-05-ea-fc-mobile-ultimate-team-pitch-with-player-cards.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ff/98/3a/ff983ab2-6203-580e-3f3d-e641009f4ab0/6_MyTeam_ICON_Beckham_version_2688_1242_EN.jpg/1280x1280bb.jpg -->

> [!example]- Spec: EA SPORTS FC Mobile — squad screen
> **What:** "My Team" on a 3D pitch: 11 player cards in formation, team rating badge, formation label.
> **Layout:** Header left: team crest + "MY TEAM 4-3-3 1 AM". Header right: coins count and a red "OVR 112" shield badge. Pitch in perspective; cards in formation rows.
> **Palette:** `#1E6B2E` pitch green, `#D4AF37` gold cards (est.), `#C8102E` OVR badge red, `#FFFFFF` text.
> **Type:** Condensed sans; card ratings bold 14pt.
> **Components:** Formation grid on a 3D pitch, team rating badge, card rarity frames.
> **Why it works:** Formation is shown in space, not as a list; the single team number summarises everything.
> **Rebuild:** Roblox: place card `BillboardGui`s on parts on a pitch model and use a fixed top-down `Camera`; or 2D: `UIGridLayout` per row inside a `Frame` with a perspective pitch image.

Source: [App Store: EA SPORTS FC Soccer Mobile 27](https://apps.apple.com/us/app/ea-sports-fc-soccer-mobile-27/id1094930513)

*(Screenshot `sleek-game-and-roblox-ui-references-06-pokemon-tcg-pocket-card-collection-grid.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/b4/01/2f/b4012f25-7c4b-7c8f-6178-f4e779074c6f/C_U30b7_U30ea_U30fc_U30b9_U3099_EN_5.5_U30a4_U30f3_U30c1iPone_8plus__04.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Pokémon TCG Pocket — collection binder
> **What:** "My cards" collection: tabs (Display Boards, Decks, Flair), a count, filter/search tools and a 5-column card grid.
> **Layout:** Rounded white tab tray at top; row with count "1,025", sort icon, a toggle, search icon. 5 columns of cards with 8px gaps; a floating round action button bottom-right. Bottom nav with 5 line icons.
> **Palette:** `#EEF2F8` background, `#FFFFFF` trays, `#2D3748` icons, card art for colour.
> **Type:** Rounded sans 14pt.
> **Components:** Neumorphic-soft tray with inner shadow, switch toggle, floating action button, 5-icon bottom nav (no labels).
> **Why it works:** The grid is the hero; UI chrome is pale and soft so 1,000 colourful cards still look tidy.
> **Rebuild:** Roblox `ScrollingFrame` + `UIGridLayout` (`CellSize` UDim2.fromScale(0.18,0), `UIAspectRatioConstraint` 0.716 on each card), `AutomaticCanvasSize = Y`. Godot `GridContainer` columns 5 inside `ScrollContainer`.

Source: [App Store: Pokémon TCG Pocket](https://apps.apple.com/us/app/pok%C3%A9mon-tcg-pocket/id6479970832)

## Picks, packs and shops

Choice and purchase screens with few options, clear rarity and visible prices.

*(Screenshot `sleek-game-and-roblox-ui-references-07-pokemon-tcg-pocket-booster-pack-picker.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/fa/54/4d/fa544d01-6f83-5ff0-368c-219c24d291b1/C_U30b7_U30ea_U30fc_U30b9_U3099_EN_5.5_U30a4_U30f3_U30c1iPone_8plus__01.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Pokémon TCG Pocket — daily booster pack picker
> **What:** Pack-opening start screen: a carousel of featured cards in a speech-bubble card, two foil packs (selected one forward), points counter and three pill buttons.
> **Layout:** Portrait. Top: diagonal pastel-rainbow banner (store caption). Middle: preview strip of 5 cards in a rounded white bubble pointing at the selected pack. Packs: the selected pack large and centred, the other smaller and behind-left. Bottom: "Offering Rates" pill left, circular back button centre, "Select other booster packs >" pill right. Pack points "0 pts" badge on the right.
> **Palette:** `#F4F6FB` near-white base, `#C9B6F2` → `#B8F0E8` pastel holo gradients (est.), `#FFFFFF` pills with `#D8DEE9` border, `#4A5568` pill text.
> **Type:** Rounded sans (similar to "M PLUS Rounded") 14pt in pills; game logo on packs.
> **Components:** Glossy foil packs with subtle parallax, frosted pill buttons, circular icon button, points badge.
> **Why it works:** Very light, glassy UI frames very loud card art; drop rates are one tap away (required by store rules in many regions).
> **Rebuild:** Roblox: packs as `ImageLabel`s in a `ViewportFrame` or 2D with `UIGradient` animated `Offset` for foil shine; pills = `TextButton` + `UICorner(1,0)` + `UIStroke(1, #D8DEE9)` + white `BackgroundTransparency 0.1`. Show odds via a "Rates" button on every paid random item.

Source: [App Store: Pokémon TCG Pocket](https://apps.apple.com/us/app/pok%C3%A9mon-tcg-pocket/id6479970832)

*(Screenshot `sleek-game-and-roblox-ui-references-08-balatro-shop-between-rounds.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/7c/f5/0a/7cf50aa2-fe8d-9cae-937d-3348c8c004ff/d086b192-bcdb-4999-8173-fd1abd9ee75a_Balatro_Screenshot_iOS_2208x1242_UK_05.png/406x228bb.png -->

> [!example]- Spec: Balatro — shop
> **What:** The between-round shop: jokers for sale with price tags, "Next Round" (red) and "Reroll $5" (green) buttons, booster packs below.
> **Layout:** Left column unchanged; a big "SHOP — Improve your run!" neon sign top-left of the shop panel; 2 item cards with `$4` tags on top; two big stacked buttons left of them; pack row underneath with `$4` tags.
> **Palette:** `#E5413E` red button, `#2BB673` green button, `#F5B243` price tags, `#1E2A2F` panel.
> **Type:** Pixel font; sign in chunky outlined letters.
> **Components:** Price tag tabs attached above items, primary/secondary big buttons, marquee sign with bulbs.
> **Why it works:** A shop with 4–6 items and 2 actions is readable in one look. Price tags sit on the item, not in a separate column.
> **Rebuild:** Roblox: each item `Frame` with a child `TextLabel` price tab (`Position` UDim2.new(0.5,0,0,-6), `AnchorPoint` (0.5,1)); hover/tap: `TweenService` `Rotation` ±3 wobble + `Size` 1.05.

Source: [App Store: Balatro+](https://apps.apple.com/us/app/balatro/id6502451661)

*(Screenshot `sleek-game-and-roblox-ui-references-09-archero-2-pick-one-of-three-skills-with-rarity-col.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/8d/42/48/8d4248c9-20d1-39f3-3d3c-7f7df3ec864e/3.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Archero 2 — choose 1 of 3 skills
> **What:** Mid-run skill choice: angel character above a ribbon "You've met an angel", three vertical cards (Rare blue, Legendary gold, Epic purple) with light beams behind.
> **Layout:** Portrait. Hero icon + ribbon top third. Three tall cards side by side; each: rarity tag in a small banner, name, big icon tile, 2-line description, pointed bottom. Light beam rises from each card in its rarity colour.
> **Palette:** `#2C8CFF` rare, `#FFC21A` legendary, `#A24BFF` epic, `#1A1F3A` card body, `#FFF2A8` ribbon.
> **Type:** Rounded heavy (Lilita One-like) names 16pt, descriptions 12pt bold.
> **Components:** Rarity-coloured beams, banner tags, pennant-shaped cards.
> **Why it works:** Rarity is shown three ways (colour, beam, tag) so even a glance tells the best pick; the choice pauses the action.
> **Rebuild:** Roblox: 3 `ImageButton` cards in `UIListLayout` (horizontal, `Padding` 12px), each with `UIGradient` beam `ImageLabel` behind (Transparency sequence 0→1 upward). Entrance: cards tween from y+60 with 0.05 s stagger.

Source: [App Store: Archero 2](https://apps.apple.com/us/app/archero-2/id6502820653)

*(Screenshot `sleek-game-and-roblox-ui-references-10-mini-metro-weekly-upgrade-choice.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple126/v4/e7/7e/18/e77e187d-47da-5118-6f37-70dfd951ba65/en-US-iOS-5.5-in-4.png/406x228bb.png -->

> [!example]- Spec: Mini Metro — pick one of two upgrades
> **What:** Weekly reward: blurred map behind, "Week 3", question line, two round icon choices with names and one-line descriptions.
> **Layout:** Centre-left text block; two 80pt dark circles with white icons side by side; each has a bold name and 2-line grey description; superscript "2" shows quantity.
> **Palette:** `rgba(255,255,255,.85)` frosted overlay, `#333333` circles, `#111111` titles, `#777777` descriptions.
> **Type:** Grotesk; "Week 3" 28pt bold; names 16pt bold; desc 11pt.
> **Components:** Blur overlay, binary choice buttons.
> **Why it works:** A modal with only two choices and no close button: you must choose, and it takes 3 seconds.
> **Rebuild:** Roblox: full-screen `Frame` (`BackgroundTransparency` 0.15 white) + `Lighting.BlurEffect.Size` tween 0→16; two `ImageButton`s in a `UIListLayout` horizontal with `Padding` 48px.

Source: [App Store: Mini Metro+](https://apps.apple.com/us/app/mini-metro/id1550663539)

*(Screenshot `sleek-game-and-roblox-ui-references-11-balatro-booster-pack-selection-grid.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2379780/ss_b8455573ec1fd2c9412f22bd8df05f2d8027a95b.1920x1080.jpg -->

> [!example]- Spec: Balatro — booster pack grid (PC)
> **What:** Eight pixel-art booster packs (Arcana, Jumbo, Mega) laid out 4x2 on a dark panel.
> **Layout:** Packs evenly spaced, slight random tilt each, holographic pixel shading; names in chunky pixel letters on a coloured band.
> **Palette:** `#2A2D3A` panel, holo `#B79CFF` / `#7FD8FF` / `#FFC4F2` (est.), `#F5B243` band.
> **Type:** Pixel font with outline.
> **Components:** Tilted pack sprites with idle wobble.
> **Why it works:** Small random rotations make a grid feel like objects on a table, not a spreadsheet.
> **Rebuild:** Godot: per pack `rotation_degrees = randf_range(-4, 4)` and a sine `position.y` bob with a per-item phase offset; Roblox `Rotation` + `RunService` sine.

Source: [Steam: Balatro](https://store.steampowered.com/app/2379780/)

## Mobile in-play HUDs

HUDs that keep the play area clear on a phone.

*(Screenshot `sleek-game-and-roblox-ui-references-12-monument-valley-3-level-with-a-single-pause-ring.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/96/3f/9a/963f9a04-5dd3-bf2d-ad86-0c4379a9d85a/5_Screenshots_1284x2778_Lighthouse.png/1280x1280bb.jpg -->

> [!example]- Spec: Monument Valley 3 — the almost-zero HUD
> **What:** A level from Monument Valley 3 (ustwo games). The only UI is a thin ring button in the top-left corner.
> **Layout:** Portrait. Art fills 100% of the screen. A 44pt hollow ring with a dot sits 24pt from the top-left safe area. Everything else (goals, hints) is told through the level itself (glowing doorway, path, character).
> **Palette:** `#1E1B2E` deep violet background (est.), `#3FB8A6` teal architecture (est.), `#F6C1D0` pink stained-glass panel, `#FFFFFF` ring at ~80% opacity.
> **Type:** None in play. Chapter titles use a light, widely tracked serif in transitions.
> **Components:** One pause/menu ring; diegetic cues (light, shape) instead of markers.
> **Why it works:** Proof that "premium" can mean "nothing on screen". The ring is white and thin so it never competes with the art.
> **Rebuild:** Roblox: one `ImageButton` (44x44 offset, `AnchorPoint` 0,0, `Position` UDim2.new(0,24,0,24) inside a `ScreenGui` with `ScreenInsets = DeviceSafeInsets`), `ImageTransparency` 0.2. Godot: `TextureButton` anchored top-left with `theme_override_constants/margin` 24. Unity: a single `Button` in a `SafeArea` RectTransform.

Source: [App Store: Monument Valley 3](https://apps.apple.com/us/app/monument-valley-3/id6443563379)

*(Screenshot `sleek-game-and-roblox-ui-references-13-zenless-zone-zero-combat-hud-in-a-phone-frame.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/34/64/16/3464161c-0827-f13d-051b-e52e38356356/EN-2688-1.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Zenless Zone Zero — combat HUD (store frame)
> **What:** HoYoverse's ZZZ mobile store frame: gameplay inside a stylised orange phone frame, with character art spilling over the edge.
> **Layout:** In-game HUD: character portrait + HP bar top-left, score "3000 PTS" in a skewed red tag, virtual stick bottom-left, 3 round skill buttons bottom-right in an arc, character-swap icons right edge.
> **Palette:** `#FF5A1F` frame orange (est.), `#111111` HUD panels, `#E7FF3A` lime HP (est.), `#FF2D55` score tag, `#FFFFFF` icons.
> **Type:** Condensed italic sans for score tags; small uppercase captions.
> **Components:** Skewed parallelogram tags, arc of round ability buttons with cooldown sweeps, slanted HP bar.
> **Why it works:** Street/graffiti identity is in the frame and tags, while the HUD itself stays small and pushed to corners.
> **Rebuild:** Skewed tags: Roblox `Frame` with `Rotation` 0 and a skewed 9-slice image, or Unity `UI.Image` with a parallelogram sprite. Ability arc: place buttons on a circle `pos = centre + radius * (cos θ, sin θ)` for θ = 200°..260°.

Source: [App Store: Zenless Zone Zero](https://apps.apple.com/us/app/zenless-zone-zero/id1606356401)

*(Screenshot `sleek-game-and-roblox-ui-references-14-stumble-guys-objective-and-qualified-counter.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/47/ee/8f/47ee8f24-65c1-33de-6e8b-24cde9a8bfd8/Screenshot2_2868x1320.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Stumble Guys — race HUD
> **What:** In-race HUD: objective tag top-left, qualified counter top-right, joystick and jump button.
> **Layout:** Landscape. Top-left: small blue tab "Objective" over a white pill "RACE TO FINISH!". Top-right: tab "Qualified" over "0/8". Bottom-left virtual stick (translucent circle), bottom-right translucent round jump button with an up arrow.
> **Palette:** `#2E9BFF` tab blue (est.), `#FFFFFF` pills, `#1B1B1B` text, controls `rgba(255,255,255,.35)`.
> **Type:** Heavy rounded display (Lilita One style) 18–24pt, uppercase.
> **Components:** Tab-on-pill labels (a tiny coloured tab sitting on top of the main pill), translucent controls.
> **Why it works:** Two facts only (goal, progress), mirrored in the top corners; controls are see-through.
> **Rebuild:** Roblox: `Frame` pill (`UICorner` 0.5) with a smaller `Frame` tab offset −12px above; text `FontFace = Enum.Font.FredokaOne` or `LuckiestGuy`. Place in `ScreenGui` with `IgnoreGuiInset = false` so it clears the top bar.

Source: [App Store: Stumble Guys](https://apps.apple.com/us/app/stumble-guys/id1541153375)

*(Screenshot `sleek-game-and-roblox-ui-references-15-asphalt-legends-race-hud-with-drift-indicator.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/a6/94/73/a69473db-37db-8c99-5207-28a9ae1ecc72/ALU_25082_S_RebrandedScreenshots_F_02_2796x1290_LS_EN.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Asphalt Legends — race HUD
> **What:** Gameplay HUD: top-left pause + position/distance, top bar nitro gauge, top-right speed and timer, right-side chevron drift indicator, left nitro button.
> **Layout:** Landscape. Top-left panel: pause square, "POS. 5/8", "DIST. 44%", "TOUCHDRIVE ON". Top-centre: long thin gradient bar (orange→purple nitro). Top-right: speed "121 km/h" in big italic numerals, red timer chip "02:01:215" under it, a block of white chevrons pointing left (drift direction). Bottom-left: round purple nitro icon.
> **Palette:** `#0F0F14` panel at 60% opacity, `#FF8A00` → `#A43CFF` nitro gradient (est.), `#E0242B` timer chip, `#FFFFFF` numerals.
> **Type:** Heavy italic condensed numerals (speed ~40pt), small caps labels 10pt.
> **Components:** Gradient gauge, italic speedo, chevron cue, translucent panels.
> **Why it works:** Italic type + gradients = speed. Information hugs the top edge so the road stays clear.
> **Rebuild:** Roblox: `Frame` gauge with `UIGradient` (ColorSequence orange→purple) and `Size` X scale = nitro; numbers `FontFace` "TitilliumWeb Bold Italic" (`Font.new("rbxasset://fonts/families/TitilliumWeb.json", Enum.FontWeight.Bold, Enum.FontStyle.Italic)`).

Source: [App Store: Asphalt Legends - Racing Game](https://apps.apple.com/us/app/asphalt-legends-racing-game/id805603214)

*(Screenshot `sleek-game-and-roblox-ui-references-16-royal-match-level-board-with-target-and-moves.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e1/3a/77/e13a77a8-7f4b-e90d-1462-2fb97781227f/7e33d9b3-9323-40f8-a631-60d44884338f_bird.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Royal Match — level HUD
> **What:** In-level top bar: Target panel (goal icons with counts), King portrait in a gold frame, Moves panel "30"; board; booster row.
> **Layout:** Three-part header: left target box, centre round avatar, right moves box (all deep blue with gold trim). Board centred. Bottom row of 4 booster circles with red count badges + settings gear.
> **Palette:** `#1D3F8F` header blue, `#F5C542` gold trim, `#FFFFFF` numbers with blue outline, `#E53935` count badges.
> **Type:** Heavy rounded numerals 36pt for moves.
> **Components:** Mirrored header panels around a character, numbered booster badges.
> **Why it works:** Goal (left) and budget (right) are symmetrical; the character in the middle reacts to play.
> **Rebuild:** Godot `HBoxContainer` with three `PanelContainer`s (`StyleBoxTexture` gold frame); badges as `Label` in a red `Panel` anchored top-right of each booster.

Source: [App Store: Royal Match](https://apps.apple.com/us/app/royal-match/id1482155847)

*(Screenshot `sleek-game-and-roblox-ui-references-17-balatro-mobile-round-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/e3/5b/fa/e35bfa67-1118-69f4-c5f5-b6f2bd4c151d/a51a7318-5cde-444c-815d-36bf538b891c_Balatro_Screenshot_iOS_2208x1242_UK_01.png/406x228bb.png -->

> [!example]- Spec: Balatro — round info sidebar (mobile)
> **What:** Balatro (LocalThunk / Playstack) during a round: left info column, jokers along the top, hand of cards.
> **Layout:** Landscape. Left column (~22% width) of stacked dark panels: blind name, "Score at least 800", round score, hand type "Two Pair lvl.1", chips × mult boxes (blue 40 × red 2), Hands/Discards counters, Run Info and Options buttons. Centre: played cards with a "+10" chip pop.
> **Palette:** `#2E7D5B` felt green (est.), `#1E2A2F` panels, `#009DFF` chips blue, `#FE5F55` mult red, `#F5B243` money/gold, `#FFFFFF` numbers.
> **Type:** Pixel font "m6x11" (Balatro uses a custom pixel typeface) with a dark drop shadow.
> **Components:** Chips × Mult pair boxes, small labelled counters, CRT-like shader on the whole screen.
> **Why it works:** All maths lives in one fixed column; colours mean the same thing everywhere (blue = chips, red = mult).
> **Rebuild:** Godot: `VBoxContainer` of `PanelContainer`s with `StyleBoxFlat` (corner radius 6, shadow size 4, shadow offset (0,4)); pixel font with `antialiasing = false`. Add a CRT `ShaderMaterial` on a `CanvasLayer` `ColorRect`.

Source: [App Store: Balatro+](https://apps.apple.com/us/app/balatro/id6502451661)

*(Screenshot `sleek-game-and-roblox-ui-references-18-pokemon-tcg-pocket-battle-board.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/2a/22/bb/2a22bbba-1674-66c3-3018-9dbdfd9249c6/C_U30b7_U30ea_U30fc_U30b9_U3099_EN_5.5_U30a4_U30f3_U30c1iPone_8plus__06.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Pokémon TCG Pocket — battle board
> **What:** Portrait battle screen: opponent active card top, your active card centre with a glowing border, bench of 3 below, "End Turn" pill.
> **Layout:** Cards stacked vertically down the centre. HP numbers (180, 120, 90, 40) in heavy numerals above each card with a thin green HP bar. "End Turn" white outline pill mid-right; "Auto" toggle top-right; deck piles at the edges; round menu button bottom-left.
> **Palette:** `#DCE4F5` pale blue board, `#7FE3FF` active glow (est.), `#3BD16F` HP bars, `#FFFFFF` pills.
> **Type:** Heavy italic numerals for HP (~28pt); rounded sans for pills.
> **Components:** Glow outline on the active card, HP bars, energy chips, auto-battle toggle.
> **Why it works:** Turn state is clear (glow = your active), and the only button is "End Turn".
> **Rebuild:** Glow: Roblox `UIStroke` (Thickness 4, `#7FE3FF`, Transparency tween 0.1↔0.5 loop) on the card frame; Unity `Outline` or a sprite with additive glow.

Source: [App Store: Pokémon TCG Pocket](https://apps.apple.com/us/app/pok%C3%A9mon-tcg-pocket/id6479970832)

*(Screenshot `sleek-game-and-roblox-ui-references-19-hearthstone-board-with-framed-play-area.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/17/2d/11/172d11da-8a89-5c59-2d2c-ed56edb1ea00/ef332d11-0726-4b38-9341-b1bce4661ab0_HS_AppStore_Updates_Screenshot_6_2688x1242_RN01.jpg/1280x1280bb.jpg -->

> [!example]- Spec: Hearthstone — battle board
> **What:** Blizzard's Hearthstone board: minions in two rows, hero portraits top/bottom, mana crystals, hand fanned at the bottom-right.
> **Layout:** Landscape. Board is a framed physical "table" with decorations in the corners (interactive props). Opponent hero top-centre in an ornate frame, your hero bottom-centre. Mana crystals "2/8" bottom-right as blue gems; deck counter "2/7" on the side; End Turn knob on the right edge.
> **Palette:** `#C8A67A` parchment board (est.), `#5A3A1E` wood frame, `#1E73D8` mana blue, `#E23C2E` attack red, `#3DBA4E` health/heal green, `#F7D46B` legendary gold.
> **Type:** Belwe Bold (Hearthstone's signature serif) for numbers with a black outline.
> **Components:** Gem stats on every card (attack bottom-left, health bottom-right), physical end-turn button, frames as diegetic UI.
> **Why it works:** The whole UI is a tabletop object: tactile, readable numbers on every unit, and the frame hides the edges of the screen.
> **Rebuild:** Unity: card prefab with `TextMeshPro` numbers (outline 0.25, font Belwe-like "Cinzel Decorative" as a free substitute); Roblox: `SurfaceGui` on a part to make diegetic boards, or `BillboardGui` per unit for stat gems.

Source: [App Store: Hearthstone](https://apps.apple.com/us/app/hearthstone/id625257520)

*(Screenshot `sleek-game-and-roblox-ui-references-20-pokemon-go-max-battle-screen.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/cf/c6/52/cfc6528e-968c-441e-4f72-8ed59a01ef9d/PGO_ASO-Screenshots-EG-02-WIN_1242x2208__static_UA_EN_NV.png/1280x1280bb.png -->

> [!example]- Spec: Pokémon GO — Max Battle HUD (store frame)
> **What:** Raid-style battle: boss with a thin green HP bar, "MAX METER" label, remaining time badge, attack button.
> **Layout:** Portrait. Top: run icon left, "MAX METER" centre with an X logo, "29 Remaining" right. Boss HP bar thin and wide under it. Your Pokémon's HP bar lower-left. Bottom-centre round attack button labelled with the move name.
> **Palette:** `#2FD3A0` HP green, `#E8E8F0` labels, `#FF3D7F` magenta storm background (marketing), `#3A6E6B` attack button (est.).
> **Type:** Rounded sans (Pokémon GO uses Lato-like UI font) 12–14pt.
> **Components:** Ultra-thin HP bars, round contextual action button, timer chip.
> **Why it works:** Very little HUD for a boss fight; the creature is the hero and the bars are thin lines.
> **Rebuild:** Roblox: HP bar = `Frame` (height 6px, `UICorner` 1,0) with an inner `Frame` sized by `HP/MaxHP`; tween width over 0.25 s and a white "damage trail" bar that catches up 0.4 s later.

Source: [App Store: Pokémon GO](https://apps.apple.com/us/app/pok%C3%A9mon-go/id1094591345)

*(Screenshot `sleek-game-and-roblox-ui-references-21-teamfight-tactics-mobile-board.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/50/85/e7/5085e741-2ff0-d8aa-0d1b-3b93407f31d8/TFT_ST1826_ASO_ScreenshotUpdates_01_2208x1242_UPDATED_v001_SCha.png/406x228bb.png -->

> [!example]- Spec: Teamfight Tactics (mobile) — board HUD
> **What:** Riot's TFT on mobile: hex board, player list on the right edge, shop and bench at the bottom (cropped in this frame), round tracker at the top.
> **Layout:** Landscape. Top-centre round tracker (stage icons). Right edge: column of player portraits with HP bars, sorted by HP. Board centre with tactician (Little Legend) character.
> **Palette:** `#0A1428` HUD navy, `#C89B3C` Riot gold borders, `#1E9E5A` HP green (est.), lush board art.
> **Type:** Beaufort for LoL-style headings, Spiegel for UI (Riot's typefaces).
> **Components:** Live-sorted player list, round tracker, gold-trim frames.
> **Why it works:** Standings are always visible but slim; the board gets ~75% of the screen.
> **Rebuild:** Roblox: right-edge `ScrollingFrame` with `UIListLayout` `SortOrder = LayoutOrder`, update `LayoutOrder = -hp` each round; frames with `UIStroke` gold 1px.

Source: [App Store: TFT: Teamfight Tactics](https://apps.apple.com/us/app/tft-teamfight-tactics/id1480616748)

*(Screenshot `sleek-game-and-roblox-ui-references-22-mini-metro-clean-map-ui.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/Purple126/v4/20/e0/12/20e012e9-febb-18cd-29ac-133f5b79bae0/en-US-iOS-5.5-in-1.png/406x228bb.png -->

> [!example]- Spec: Mini Metro — clean strategy UI
> **What:** Mini Metro (Dinosaur Polo Club): a metro map built from coloured lines; UI is tiny and at the edges.
> **Layout:** Map fills the screen. Top-right: day "MON" + "131" passengers + round clock. Left edge: 3 small round resource icons (locomotive, carriage, tunnel). Right edge: column of line colour dots (filled = in use, grey = locked).
> **Palette:** `#F5EFE1` paper land (est.), `#BFE1F2` water (est.), lines `#E53935` `#43A047` `#AB47BC` `#1E88E5`, `#333333` icons.
> **Type:** Clean grotesk (Helvetica-like) 12–14pt.
> **Components:** Colour dots as line selectors, clock dial, outline station shapes.
> **Why it works:** The data (map) is the UI. Colour has one meaning (line identity).
> **Rebuild:** Godot `Line2D` with `joint_mode = ROUND`, `width = 8`; selectors `TextureButton` circles in a right-side `VBoxContainer`. Unity `LineRenderer` with `numCornerVertices = 6`.

Source: [App Store: Mini Metro+](https://apps.apple.com/us/app/mini-metro/id1550663539)

*(Screenshot `sleek-game-and-roblox-ui-references-23-ea-fc-mobile-head-to-head-lobby.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/e5/1d/6f/e51d6fe3-b381-644c-eb34-ec7892772045/3_QuickMatch_Ronaldinho_Pedri_2688_1242_EN.jpg/1280x1280bb.jpg -->

> [!example]- Spec: EA SPORTS FC Mobile — H2H ready lobby
> **What:** Versus lobby: two players in kits in a tunnel, flags and names at the top corners, round countdown "12", READY bar.
> **Layout:** Landscape. Symmetric: home player left, away right, giant faded "HOME"/"AWAY" vertical words on the walls. Centre: round countdown badge with green ring. Under the home player a lime "READY" pill.
> **Palette:** `#6B2BD9` violet light wall (est.), `#3CFF8F` lime ready/accent (est.), `#0B0B12` dark, `#FFFFFF` names.
> **Type:** Bold condensed sans (EA's FC typeface), uppercase.
> **Components:** Countdown ring, status pill, flag chips.
> **Why it works:** Mirror symmetry makes it instantly "you vs them"; the countdown removes the need for a Start button.
> **Rebuild:** Roblox: two `ViewportFrame`s for characters; countdown `TextLabel` inside an `ImageLabel` ring with `UIGradient` `Rotation` tween as the timer sweep.

Source: [App Store: EA SPORTS FC Soccer Mobile 27](https://apps.apple.com/us/app/ea-sports-fc-soccer-mobile-27/id1094930513)

## PC and console: menus with a strong identity

Menu systems with one identity idea applied everywhere. Persona and Metaphor are the reference for "stylish"; Hades II and Neon White for dialogue.

*(Screenshot `sleek-game-and-roblox-ui-references-24-persona-5-royal-calendar-and-dialogue-box.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1687950/ss_663171dc3afce8fe987e57e8659f91b69faa39bc.1920x1080.jpg -->

> [!example]- Spec: Persona 5 Royal — calendar stamp + dialogue
> **What:** Atlus' Persona 5 Royal: classroom scene with the date stamp ("5/16 Monday, Morning", weather icon) top-left and a jagged dialogue box with portrait.
> **Layout:** Date stamp: big tilted numerals in black-and-white with a sun icon. Dialogue: black speech shape with a white outline and spiky tail, speaker name in a white tag on the top edge, portrait overlapping the left. Small control hints bottom-right (FFWD, Auto, Log).
> **Palette:** `#000000`, `#FFFFFF`, `#E60012` Persona red (est.).
> **Type:** Mixed ransom-note display type (cut-out letters, varied fonts) for headers; clean serif-ish for dialogue 18px.
> **Components:** Tilted shapes (−5° to −12°), jagged polygons, outlined speech boxes.
> **Why it works:** A strict 3-colour palette lets wild, rotated shapes stay readable; style = brand.
> **Rebuild:** Roblox: dialogue `ImageLabel` with a 9-slice jagged-polygon PNG, `Rotation` −3; name tag a separate `Frame` rotated −8. Typewriter text: `TextLabel.MaxVisibleGraphemes` incremented every 0.02 s.

Source: [Steam: Persona 5 Royal](https://store.steampowered.com/app/1687950/)

*(Screenshot `sleek-game-and-roblox-ui-references-25-persona-5-royal-battle-hud-with-weak-popup.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1687950/ss_ed4f15d50417a60b5d4b712c8eb0ea1d8ba876bc.1920x1080.jpg -->

> [!example]- Spec: Persona 5 Royal — battle HUD
> **What:** Battle: skill name tag top-left ("Zio"), "WEAK" hit callout, party HP/SP bottom-right as tilted portraits, cat mascot commentary top-right.
> **Layout:** Party stack bottom-right: 4 small character heads, each with slanted HP (green) and SP (pink) numbers. Hit callout in the middle in red/white spiky letters. Commentary bubble top-right.
> **Palette:** `#000000`, `#FFFFFF`, `#E60012` red, `#56E25E` HP, `#FF7AC6` SP (est.).
> **Type:** Hand-cut italic numerals.
> **Components:** Tilted party plates, callout pops with scale bounce.
> **Why it works:** Feedback ("WEAK") is huge and short; status is tucked into a corner.
> **Rebuild:** Godot: `Label` with `theme_override_font_sizes` 72, `rotation_degrees` −10, tween `scale` 1.6→1.0 over 0.18 s with `TRANS_BACK`.

Source: [Steam: Persona 5 Royal](https://store.steampowered.com/app/1687950/)

*(Screenshot `sleek-game-and-roblox-ui-references-26-metaphor-refantazio-world-map-with-mission-panel.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/ss_9809b4bfb257dc3e4f39f3f54fad1768234c03ad.1920x1080.jpg -->

> [!example]- Spec: Metaphor: ReFantazio — world map
> **What:** Atlus' Metaphor: an illustrated parchment map with a location panel and mission list.
> **Layout:** Map fills the screen. Top-left: location title "Imp's Den" with italic description and a sub-list. Top-right: date block and red "MISSION" label. Centre: compass-like cursor ring.
> **Palette:** `#D9CFB0` parchment (est.), `#2B2B2B` ink text, `#C0392B` mission red, `#E9E2CC` panels.
> **Type:** Classic serif (Garamond-like) with italics; large date numerals in a display serif.
> **Components:** Ring cursor, ink-line separators, parchment panels.
> **Why it works:** "Painted book" UI: menus feel like illuminated manuscripts, matching the fantasy world.
> **Rebuild:** Unity UI Toolkit with a parchment 9-slice background; serif `Cormorant Garamond`/`EB Garamond` (free). Roblox: `Font.new("rbxasset://fonts/families/Merriweather.json")` or upload a custom font where allowed.

Source: [Steam: Metaphor: ReFantazio](https://store.steampowered.com/app/2679460/)

*(Screenshot `sleek-game-and-roblox-ui-references-27-metaphor-refantazio-party-menu-with-diagonal-portr.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/ss_dd1158073d02bf6afcbbac46dc8378bdf80f5fa4.1920x1080.jpg -->

> [!example]- Spec: Metaphor: ReFantazio — PARTY menu
> **What:** Party screen: giant word "PARTY" cut by the top edge, character list on the left with HP/MP and level, big diagonal character portraits right.
> **Layout:** Left list (~40% width): each row a tilted white slab with name, archetype, HP/MP bars and level "20"; selected row in red. Right: 3 large portraits sliced into diagonal strips; bottom labels for formation (FRONT / BACK).
> **Palette:** `#F2EEE4` paper white, `#1A1A1A` ink, `#D7261E` selection red, `#2C6C74` teal background (est.).
> **Type:** Huge high-contrast serif (Didone-like) for "PARTY"; condensed serif numbers.
> **Components:** Tilted list rows, sliced portraits, oversized cropped titles.
> **Why it works:** Editorial typography (huge cropped serif) makes a plain list feel like a magazine spread.
> **Rebuild:** Roblox: `ScrollingFrame` rows with `Rotation` −2 and `ClipsDescendants`; title `TextLabel` `TextSize` 160 placed half off-screen. Unity: masks with `RectMask2D` for portrait strips.

Source: [Steam: Metaphor: ReFantazio](https://store.steampowered.com/app/2679460/)

*(Screenshot `sleek-game-and-roblox-ui-references-28-metaphor-refantazio-equipment-menu.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/ss_edd0ac6a3973c14a6ea5f05c2db0756fdeb7adfd.1920x1080.jpg -->

> [!example]- Spec: Metaphor: ReFantazio — EQUIPMENT menu
> **What:** Equipment screen using the same system: cropped giant "EQUIPMENT" word, character list with stats, weapon art on the right.
> **Layout:** Same grid as Party: left list, right art, stat changes shown as small numbers with arrows.
> **Palette:** As Party, with `#7ED0D8` teal highlights (est.).
> **Type:** Didone display + condensed serif numbers.
> **Components:** Before/after stat numbers, item art panel.
> **Why it works:** Every menu shares one layout grammar (giant title, left list, right art), so players learn it once.
> **Rebuild:** Make one "menu template" (title, list, detail) and reuse it for every screen; swap only the title text and the right panel.

Source: [Steam: Metaphor: ReFantazio](https://store.steampowered.com/app/2679460/)

*(Screenshot `sleek-game-and-roblox-ui-references-29-metaphor-refantazio-battle-with-command-wheel.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/ss_508f318eca41537a561d0c999b881b3e03dbd965.1920x1080.jpg -->

> [!example]- Spec: Metaphor: ReFantazio — battle commands
> **What:** Turn-based battle: the command list fans out diagonally beside the active character, party panel bottom-right, turn icons top-left, enemy name on a red slab.
> **Layout:** Commands (Archetype, Weapon, Item, Guard, Rush…) are stacked on a curve to the left of the character, each with a huge initial letter, a small label and a controller-button glyph, over red/cyan paint splashes. Party list bottom-right: tilted rows with HP/MP and portrait strips. Turn-order star icons top-left; red "MISSION" slab top-right.
> **Palette:** `#E9334F` red/pink slabs, `#FFFFFF`, `#111111`, `#3CC6E6` cyan accents (est.).
> **Type:** Condensed serif and italic labels.
> **Components:** Radial menu, turn counter icons, tilted party plates.
> **Why it works:** Commands appear where your eyes already are (on the character), not in a corner list.
> **Rebuild:** Godot: place `TextureButton`s at `Vector2(cos(a), sin(a)) * radius` around the character's screen position (`camera.unproject_position`).

Source: [Steam: Metaphor: ReFantazio](https://store.steampowered.com/app/2679460/)

*(Screenshot `sleek-game-and-roblox-ui-references-30-hades-ii-dialogue-with-name-plate.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/ss_f28befd916e59b8bf0a8a801b8a498b8adaa01eb.1920x1080.jpg -->

> [!example]- Spec: Hades II — dialogue box
> **What:** Supergiant's Hades II: the character portrait stands on the left, a dark ornate dialogue box sits on the right with a name plate "MELINOË / PRINCESS OF THE UNDERWORLD".
> **Layout:** Portrait full height left-of-centre (~30% width). Dialogue box ~45% width, lower-right third, with a carved frame and a small name tab on the top-left edge; 2 lines of text.
> **Palette:** `#0E1A17` box fill at ~85%, `#7FD6B4` jade title (est.), `#C8B37A` gold frame (est.), `#E8E4DA` body text.
> **Type:** Display serif in small caps for names (similar to "Cinzel"), humanist sans for body 22px.
> **Components:** Name tab + subtitle, ornamental border, art behind stays visible.
> **Why it works:** The box is small and placed away from the character's face; title + epithet gives lore in one glance.
> **Rebuild:** Roblox: `ImageLabel` box (9-slice ornate frame, `SliceScale` 0.5), name `TextLabel` with `Font.new("rbxasset://fonts/families/Merriweather.json")`; subtitle smaller, `TextColor3` jade.

Source: [Steam: Hades II](https://store.steampowered.com/app/1145350/)

*(Screenshot `sleek-game-and-roblox-ui-references-31-neon-white-visual-novel-dialogue.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1533420/ss_38fc87620e7706535193143404488e5c10863813.1920x1080.jpg -->

> [!example]- Spec: Neon White — visual-novel dialogue
> **What:** Story scene: two characters drawn in black-and-white manga style with a red accent, name in red script, 2-line text on a black band.
> **Layout:** Characters occupy the top 70%; a full-width black band holds the name (top-left, red brush font) and the text; a small down-triangle "next" marker bottom-right.
> **Palette:** `#000000` band, `#FFFFFF` text, `#E3263A` name and hair accent, `#5EC8F2` sky (est.).
> **Type:** Brush script for names, clean sans for text.
> **Components:** Full-width text band, next marker.
> **Why it works:** Full-width band is the simplest dialogue UI and works on any screen width.
> **Rebuild:** Roblox: `Frame` `Size` UDim2.new(1,0,0.22,0), `Position` (0,0,0.78,0), black 0.1 transparency; next arrow bobs with a sine.

Source: [Steam: Neon White](https://store.steampowered.com/app/1533420/)

*(Screenshot `sleek-game-and-roblox-ui-references-32-hi-fi-rush-comms-call-with-character-panels.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1817230/ss_62a7ff68fff7850be6a0784eff41edafd33b2099.1920x1080.jpg -->

> [!example]- Spec: Hi-Fi RUSH — team comms panels
> **What:** Team video-call UI: a wall of five comic-style call windows (Korsica, Roquefort, Kale, Mimosa, Zanzo) behind the player character.
> **Layout:** 5 portrait windows in a row inside a dark monitor frame; the centre one is larger and raised (the boss). Under each portrait: name plate plus three call buttons (green camera, mic, red hang-up). The 3D character stands in front, cropping the bottom of the frame.
> **Palette:** Per character: `#E23B3B`, `#F0A23B`, `#3BA4F0`, `#79D14A` backgrounds (est.), `#111111` gutters.
> **Type:** Comic caps.
> **Components:** Comic-panel strip, name plates.
> **Why it works:** Turns a radio call into a comic page; each speaker has a colour.
> **Rebuild:** Roblox `UIListLayout` horizontal of `Frame`s with `UIStroke` 6px black, `UIPadding`; animate in with stagger.

Source: [Steam: Hi-Fi RUSH](https://store.steampowered.com/app/1817230/)

## PC and console: clean HUDs

Modern shooter, action and racing HUDs that stay small.

*(Screenshot `sleek-game-and-roblox-ui-references-33-marvel-rivals-in-match-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2767030/6c0420edcebe1ebfcf4a66bd4611e8a9100ae7f7/ss_6c0420edcebe1ebfcf4a66bd4611e8a9100ae7f7.1920x1080.jpg -->

> [!example]- Spec: Marvel Rivals — match HUD
> **What:** NetEase's Marvel Rivals hero shooter HUD: portrait + HP bottom-left, ability icons bottom-right, ultimate meter bottom-centre.
> **Layout:** Bottom-left: hero emblem in a slanted frame with a thin HP bar and number. Bottom-centre: compact HP/ult readout. Bottom-right: row of ability icons with key hints, ultimate charge. Top: objective and team status (thin).
> **Palette:** `#F5D90A` comic yellow (est.), `#FFFFFF`, `#1A1A1A` panels at 40%, `#4FC3F7` ally blue, `#FF5252` enemy red.
> **Type:** Bold italic comic-style sans.
> **Components:** Slanted frames, key-hint chips, radial ult meter.
> **Why it works:** Comic-book flavour lives in angles and yellow accents while the bulk of the HUD is small and translucent.
> **Rebuild:** Roblox: ability slots as `ImageButton`s with `UIGradient` cooldown (`Transparency` sequence edited each frame) and `TextLabel` key hint chips; slanted frames via skewed sprite images.

Source: [Steam: Marvel Rivals](https://store.steampowered.com/app/2767030/)

*(Screenshot `sleek-game-and-roblox-ui-references-34-the-finals-first-person-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2073850/4c29090e4c91ae9559edd0cad0a9f612b6c57b7b/ss_4c29090e4c91ae9559edd0cad0a9f612b6c57b7b.1920x1080.jpg -->

> [!example]- Spec: THE FINALS — first-person HUD
> **What:** Embark's THE FINALS: game-show arena shooter with a crisp minimal HUD.
> **Layout:** Top-centre: team cash-out scores. Left: squad list with small health bars. Bottom-left: own health bar. Bottom-right: ammo + gadget slots. Centre: tiny crosshair.
> **Palette:** `#FFFFFF` UI text, `#E8FF3A` / `#FF3B6B` team colours (est.), `rgba(0,0,0,.35)` panels.
> **Type:** Wide geometric sans (Druk Wide-like for headers, monospace numbers).
> **Components:** Squad list, thin bars, gadget slots with counts.
> **Why it works:** TV-broadcast look: clean white type, colour only for teams.
> **Rebuild:** Unity: `TextMeshPro` with `Monospace` tag `<mspace=0.6em>` for ammo so digits don't jump.

Source: [Steam: THE FINALS](https://store.steampowered.com/app/2073850/)

*(Screenshot `sleek-game-and-roblox-ui-references-35-hi-fi-rush-hud-with-rhythm-and-score.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1817230/ss_382e9d5abb00498eee6a86b0366a2db7826268b7.1920x1080.jpg -->

> [!example]- Spec: Hi-Fi RUSH — combat HUD
> **What:** Tango Gameworks' rhythm action game: health as a guitar-shaped bar top-left, beat indicator, score/rank badge top-right.
> **Layout:** Top-left: guitar-neck shaped HP bar + reverb gauge. Top-right: rank letter "B" in a circle + score. Hits produce comic-style onomatopoeia.
> **Palette:** `#FFD400` yellow, `#00B3FF` cyan, `#FF2E88` magenta, `#111111` outlines.
> **Type:** Comic display type with thick outlines.
> **Components:** Shaped bars (theme object as meter), rank badge, beat-synced pulses.
> **Why it works:** The HUD pulses to the beat, so the UI teaches the core mechanic.
> **Rebuild:** Roblox: drive `UIScale.Scale` 1.0→1.06→1.0 on each beat from `SoundService` timing (`Sound.TimePosition` modulo beat length).

Source: [Steam: Hi-Fi RUSH](https://store.steampowered.com/app/1817230/)

*(Screenshot `sleek-game-and-roblox-ui-references-36-death-stranding-racing-hud-with-lap-times.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1850570/ss_73eb002b5070299aae3727bd07ce6d51e4a82b10.1920x1080.jpg -->

> [!example]- Spec: DEATH STRANDING DIRECTOR'S CUT — race HUD
> **What:** The Fragile Circuit racing mode: thin, sci-fi timing HUD over the track.
> **Layout:** Top-left: "RECORD TIME" and "TOTAL TIME 04'27.43" stacked. Top-right: "3/3" lap count large, lap time "01'14.08", position deltas in red. Chevrons on track barriers.
> **Palette:** `#FFFFFF` text, `#7FD3FF` cyan accents, `#FF4D4D` negative deltas, no panels (text straight on the image with a soft shadow).
> **Type:** Thin wide sans with tabular numerals; tiny labels 10px caps.
> **Components:** Label-over-value pairs, delta colouring.
> **Why it works:** No boxes at all: thin type and colour only, which looks expensive and keeps the view open.
> **Rebuild:** Unity `TextMeshPro` with `fontWeight Light`, `<mspace>` for digits, and a 2px soft drop shadow (Underlay). Roblox: `TextStrokeTransparency 0.85` gives a soft halo.

Source: [Steam: DEATH STRANDING DIRECTOR'S CUT](https://store.steampowered.com/app/1850570/)

*(Screenshot `sleek-game-and-roblox-ui-references-37-marathon-minimal-dark-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3065800/8d6f12e089ef10ea63ce7dedb75225bc94670480/ss_8d6f12e089ef10ea63ce7dedb75225bc94670480.1920x1080.jpg -->

> [!example]- Spec: Marathon (Bungie) — extraction HUD
> **What:** Bungie's Marathon: very small corner HUD over a dark forest scene with bold graphic-design accents.
> **Layout:** Top-left: match timer chip "17:12". Top-centre: score/objective readout with a lime label. Bottom-left: team list with tiny avatars and coloured bars, own health/shield bars. Bottom-centre: ability icons. Bottom-right: ammo counts.
> **Palette:** `#0B0B0B` panels, `#C8FF00` acid-lime accent (est.), `#FF3EA5` / `#2DE2E6` team colours (est.), `#FFFFFF` text.
> **Type:** Mono and condensed sans at 10–12px, uppercase.
> **Components:** Thin multi-segment bars, mono labels, square ability icons.
> **Why it works:** Graphic-design poster language (mono, acid colours, tiny labels) gives identity while taking ~5% of the screen.
> **Rebuild:** Roblox: all labels `TextSize` 12 with `Font.new("rbxasset://fonts/families/RobotoMono.json")`; segmented bars via `UIListLayout` of 10 small `Frame`s, coloured by index ≤ value.

Source: [Steam: Marathon](https://store.steampowered.com/app/3065800/)

*(Screenshot `sleek-game-and-roblox-ui-references-38-neon-white-card-hud-and-demon-counter.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1533420/ss_d8c2c0eb97bc25344f24da92e55b6420ca94c607.1920x1080.jpg -->

> [!example]- Spec: Neon White — card HUD
> **What:** Angel Matrix's Neon White: speedrun FPS where weapons are cards; card stack bottom-right, character portrait bottom-left, demon count top-left.
> **Layout:** Top-left: tilted black badge "11 Demons". Bottom-left: manga-style portrait + 3 pink hearts. Bottom-right: active card (yellow "Elevate" with a pistol icon) large, next card smaller behind; ammo pips next to it.
> **Palette:** `#F5D90A` yellow card, `#111111` ink, `#FF5DA2` hearts, `#FFFFFF` sky-white world.
> **Type:** Blackletter-meets-handwritten for card names; bold condensed numerals.
> **Components:** Card stack HUD, portrait with emotion states, tilted counter badge.
> **Why it works:** The HUD is the game's collectible (cards); colour per card type means you know your weapon without reading.
> **Rebuild:** Roblox: card `ImageLabel`s in a `Frame` with `Rotation` 8 and `ZIndex` order; swap animation: active card tween off-screen right (0.12 s), next card scale 0.8→1.

Source: [Steam: Neon White](https://store.steampowered.com/app/1533420/)

## Roblox: official Laser Tag sample and platform zones

Roblox's own UI design curriculum builds a complete, clean shooter UI. The two docs diagrams show the default CoreGui and the mobile reserved zones every Roblox HUD must avoid.

*(Screenshot `sleek-game-and-roblox-ui-references-39-roblox-laser-tag-sample-blaster-picker.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/tutorials/user-interface-design/Section1/Intro.jpg -->

> [!example]- Spec: Roblox Laser Tag sample — "Pick a blaster"
> **What:** From Roblox's official UI design curriculum (Laser Tag sample): a weapon picker bar.
> **Layout:** Centred bottom-third panel: a trapezoid header tab "PICK A BLASTER", a dark rounded bar with left/right arrow buttons and 2–3 blaster thumbnails (selected one on a white tile), a small white "SELECT" button below.
> **Palette:** `#1F232B` dark bar (est.), `#E7EBF0` header tab and buttons, `#FFFFFF` selected tile, hexagon pattern backdrop in blue/pink.
> **Type:** Montserrat-like sans, small caps 10–12px (Roblox's curriculum uses `GothamSSm`/`BuilderSans`).
> **Components:** Trapezoid tab header, carousel arrows, selected-state tile.
> **Why it works:** Header tab + bar + one button is a reusable pattern for any picker.
> **Rebuild:** Roblox: trapezoid tab = `ImageLabel` (trapezoid PNG) or a `Frame` with two rotated corner frames; carousel = `ScrollingFrame` with `UIListLayout` horizontal + `UIPageLayout` if you want snap paging.

Source: [Roblox Creator Docs: UI design curriculum (Laser Tag sample)](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/choose-an-art-style)

*(Screenshot `sleek-game-and-roblox-ui-references-40-roblox-laser-tag-sample-player-info-badge.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/tutorials/user-interface-design/Section1/PlayerInfoPreview.png -->

> [!example]- Spec: Roblox Laser Tag sample — player info badge
> **What:** Bottom-left player badge: team icon tile, avatar headshot, username on a slanted white bar.
> **Layout:** Team colour square (teal `#00C6A2` with a team glyph) + square headshot + a long white parallelogram bar with the name in bold.
> **Palette:** `#00C6A2` green team (est.), `#F3F4F6` bar, `#111111` text.
> **Type:** Bold sans 24px (Builder Sans Bold).
> **Components:** `Players:GetUserThumbnailAsync` headshot, slanted bar.
> **Why it works:** Identity (team + face + name) in one strip; the slant adds motion.
> **Rebuild:** Roblox: `ImageLabel.Image = Players:GetUserThumbnailAsync(userId, Enum.ThumbnailType.HeadShot, Enum.ThumbnailSize.Size150x150)`; bar = `ImageLabel` with a parallelogram 9-slice.

Source: [Roblox Creator Docs: UI design curriculum (Laser Tag sample)](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/choose-an-art-style)

*(Screenshot `sleek-game-and-roblox-ui-references-41-roblox-laser-tag-sample-respawn-banner.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/tutorials/user-interface-design/Section1/RespawningPreview.png -->

> [!example]- Spec: Roblox Laser Tag sample — "Tagged — you're out / Respawning…"
> **What:** Full-width respawn banner.
> **Layout:** Red gradient tag "TAGGED - YOU'RE OUT!" sitting on top of a dark trapezoid band with "Respawning…" centred.
> **Palette:** `#E3263A` → transparent red gradient, `#1C2430` band (est.), `#FFFFFF` text.
> **Type:** Bold sans 28px; tag 12px caps.
> **Components:** Gradient label, trapezoid band.
> **Why it works:** Tells you what happened and what happens next in two lines.
> **Rebuild:** `UIGradient` with `Transparency = NumberSequence.new({NumberSequenceKeypoint.new(0,1), NumberSequenceKeypoint.new(0.5,0), NumberSequenceKeypoint.new(1,1)})` on the red tag.

Source: [Roblox Creator Docs: UI design curriculum (Laser Tag sample)](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/choose-an-art-style)

*(Screenshot `sleek-game-and-roblox-ui-references-42-roblox-laser-tag-sample-objective-banner-and-team-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/tutorials/gameplay-scripting/Creating-Teams/Objective-UI.jpg -->

> [!example]- Spec: Roblox Laser Tag sample — objective + team scores
> **What:** Top-centre objective banner with two team score bars.
> **Layout:** Trapezoid header "OBJECTIVE", dark band with one sentence ("Tag opposing players to score points! First team to 3 points wins."), then two gradient score bars meeting in the middle (green left, pink right) with score chips "0".
> **Palette:** `#1E2733` band, `#E7EBF0` tab, `#00C6A2` green team, `#E86BD3` pink team (est.).
> **Type:** Builder Sans 14px.
> **Components:** Mirrored score bars that fade outward.
> **Why it works:** Goal and score live together at the top-centre where everyone looks first.
> **Rebuild:** Two `Frame`s with `UIGradient` (transparency 0 at centre → 1 at the outer edge); score chips `TextLabel` with `UICorner` 4px.

Source: [Roblox Creator Docs: UI design curriculum (Laser Tag sample)](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/choose-an-art-style)

*(Screenshot `sleek-game-and-roblox-ui-references-43-roblox-laser-tag-sample-full-mobile-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/tutorials/user-interface-design/Section3/BlasterButton-Intro.jpg -->

> [!example]- Spec: Roblox Laser Tag sample — complete mobile HUD
> **What:** The finished sample HUD on a phone: objective top-centre, hexagon crosshair, player badge bottom-left, blaster button bottom-right, thumbstick.
> **Layout:** Everything at the edges; centre has only a small hexagon reticle. Blaster cooldown icon above the jump button.
> **Palette:** As above; pastel level art.
> **Type:** Builder Sans.
> **Components:** Hexagon crosshair, cooldown icon, objective banner.
> **Why it works:** A good default layout for any Roblox shooter on mobile.
> **Rebuild:** `ScreenGui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets`; anchor each element to its corner with `AnchorPoint`; scale with `UIScale` based on `workspace.CurrentCamera.ViewportSize.Y / 720`.

Source: [Roblox Creator Docs: UI design curriculum (Laser Tag sample)](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/implement-designs-in-studio)

*(Screenshot `sleek-game-and-roblox-ui-references-44-roblox-coregui-elements-labelled.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/ui/misc/CoreGui-Elements.jpg -->

> [!example]- Spec: Roblox — default CoreGui elements (docs diagram)
> **What:** Roblox docs image labelling the built-in UI: Chat Window, Self View, Emotes Menu, Player List, Health Bar, Capture, Backpack.
> **Layout:** Chat top-left, self view below it, player list top-right with health bar above, emote wheel centre, backpack hotbar bottom-centre, capture button right edge.
> **Palette:** Docs callouts in `#8B5CF6` purple; CoreGui dark translucent panels.
> **Type:** Builder Sans.
> **Components:** Every place where your own UI must not collide.
> **Why it works:** Use as the "keep-out map" before placing a custom HUD.
> **Rebuild:** Hide what you replace: `StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)` (and `PlayerList`, `Health`, etc.). Keep the top bar area clear (`GuiService:GetGuiInset()`).

Source: [Roblox Creator Docs: Wireframe your layouts](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/wireframe-your-layouts)

*(Screenshot `sleek-game-and-roblox-ui-references-45-roblox-mobile-touch-reserved-zones.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/ui/misc/Touch-Reserved-Zones.png -->

> [!example]- Spec: Roblox — mobile touch reserved zones (docs)
> **What:** Roblox docs: the dynamic thumbstick zone (bottom-left quarter) and jump button zone (bottom-right) on phones, plus the top-left Roblox menu buttons.
> **Layout:** Red outlined zones over a phone screenshot.
> **Palette:** `#E3263A` callouts.
> **Type:** n/a.
> **Components:** Thumbstick zone, jump zone, top bar.
> **Why it works:** Shows exactly where custom buttons will be blocked by thumbs or default controls.
> **Rebuild:** Put custom action buttons in an arc above/left of the jump button (not inside it); use `ContextActionService:BindAction(..., true)` for auto-created touch buttons or your own `ImageButton`s ≥ 48px.

Source: [Roblox Creator Docs: Wireframe your layouts](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/wireframe-your-layouts)

## Roblox: real experiences

Two top experiences with dense but ordered (Jailbreak) and near-zero (Frontlines) HUDs.

*(Screenshot `sleek-game-and-roblox-ui-references-46-jailbreak-hud-with-speedometer-and-side-buttons.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tr.rbxcdn.com/180DAY-aa1dbe82b3d900fb3e137cbd52ac55bf/768/432/Image/Png/noFilter -->

> [!example]- Spec: Jailbreak — driving HUD
> **What:** Badimo's Jailbreak (a long-running top Roblox experience): driving HUD with speed, side button columns, minimap and money.
> **Layout:** Bottom-centre: "100 MPH" with lock and headlight icons and a fuel/nitro bar. Left: column of round icon buttons + minimap + time "8:45 AM" + money with a green "+". Right: column of square action buttons; leaderboard top-right; chat top-left.
> **Palette:** `#1A1A1A` panels at 50%, `#2ECC40` money green, `#FFFFFF` icons, `#E53935` close/red.
> **Type:** Bold condensed sans (Gotham/Builder).
> **Components:** Speed readout, button columns, minimap.
> **Why it works:** Dense but ordered: two columns, one centre readout; everything semi-transparent.
> **Rebuild:** Two `Frame`s with `UIListLayout` (vertical, `Padding` 8px) anchored left/right middle; minimap via a `ViewportFrame` or a scrolling map image.

Source: [Roblox: Jailbreak](https://www.roblox.com/games/606849621/)

*(Screenshot `sleek-game-and-roblox-ui-references-47-frontlines-minimal-fps-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://tr.rbxcdn.com/180DAY-91cae505f7bbdc2782ea0927c9b1502b/768/432/Image/Png/noFilter -->

> [!example]- Spec: Frontlines — minimal realistic FPS HUD
> **What:** A realistic Roblox FPS with a console-shooter HUD: compass top-centre, objective text, tiny ammo readout, dog-tag pickup marker.
> **Layout:** Top-left round minimap outline. Top-centre: compass strip + "ELIMINATE THE OPPOSITION". Right-centre: dog-tag world marker "DEPOSIT 248 M". Bottom-right: weapon silhouette + "15" ammo. Bottom-left: "PRESS '/' TO CHAT".
> **Palette:** `#FFFFFF` text at 80%, no panels, dark scene.
> **Type:** Small uppercase sans 11–12px.
> **Components:** Compass, world-space markers, silhouette weapon icon.
> **Why it works:** Looks like a AAA shooter because almost nothing is boxed and text is tiny and white.
> **Rebuild:** World marker: `BillboardGui` with `AlwaysOnTop = true`, distance text updated per frame; compass: a long `ImageLabel` inside a `ClipsDescendants` frame, offset by camera yaw.

Source: [Roblox: Frontlines](https://www.roblox.com/games/5938036553/)

## Roblox: premium UI from DevForum designers

Portfolio and resource posts from the Roblox DevForum that show non-cartoon Roblox UI. They belong to their creators: study the structure, don't lift the art.

*(Screenshot `sleek-game-and-roblox-ui-references-48-roblox-loadout-skins-screen-by-a-devforum-ui-desig.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/b/9/4/a/b94a4abd47a3e4c9487a1227f53fc5048ba9fbba.jpeg -->

> [!example]- Spec: Roblox loadout / skins screen (DevForum portfolio)
> **What:** A portfolio piece posted on the Roblox DevForum: a dark premium "LOADOUT — Recurve Bow" skin selector.
> **Layout:** Header with title + italic subtitle; tab row (Overview, Skins, Charms, Stickers, Animations) with the active tab white. Left: 3-column grid of skin tiles with price chips. Right: big 3D bow model, item name "NIGHT CARBON" in heavy italic, flavour line, description, white skewed "APPLY" button. Footer: "ESC Back" and small currency/level icons.
> **Palette:** `#07070C` → `#141432` dark navy, `#FFFFFF` active tab and Apply, `#F5C542` coin, rarity glows purple/blue.
> **Type:** Heavy italic display (e.g. "Montserrat Black Italic"), small caps tabs.
> **Components:** Tab row, price-chip tiles, hero model, skewed CTA.
> **Why it works:** Grid on the left, hero on the right is the standard premium store layout (as in big console shooters).
> **Rebuild:** Roblox: `ViewportFrame` for the bow with slow `CFrame.Angles(0, t*0.5, 0)` rotation; tiles `UIGridLayout` 3 columns; Apply button `ImageButton` skew sprite + `UIGradient` shine sweep tween.

Source: [Roblox DevForum: [OPEN] Roblox UI/UX Designer | Front-Page Experience / 1B+ Visits](https://devforum.roblox.com/t/open-roblox-uiux-designer-front-page-experience-1b-visits/4996994)

*(Screenshot `sleek-game-and-roblox-ui-references-49-roblox-settings-screen-with-crosshair-editor.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/c/f/b/e/cfbef7241cb767ca19a0bded9f8157d57d808e2d.png -->

> [!example]- Spec: Roblox settings with crosshair editor (DevForum portfolio)
> **What:** Same designer: a SETTINGS screen with category tabs and a live crosshair preview.
> **Layout:** Tab row (Graphics, Sound, General, Camera, Misc, Crosshair active, Keybinds, Favorites). Left: profile dropdown with save/copy/import icons; red section headers (General, Bars) with Reset; rows with icon, title, grey helper text, purple toggle or slider + value. Right: "Saved Crosshair vs Current" previews and Revert/Apply.
> **Palette:** `#0C0C14` base, `#B5121B` → `#E3263A` red section headers (est.), `#8B5CF6` toggles/sliders, `#FFFFFF` text.
> **Type:** Bold italic headings, 12px helper text.
> **Components:** Section headers with Reset, live preview, Revert/Apply pair.
> **Why it works:** Every setting has a one-line explanation and changes preview live before applying.
> **Rebuild:** Roblox: each row a template `Frame` cloned from data (`{name, desc, type, min, max}`); slider with `UIDragDetector` (or InputBegan/Changed) and value label; save to `DataStore` via a remote on Apply only.

Source: [Roblox DevForum: [OPEN] Roblox UI/UX Designer | Front-Page Experience / 1B+ Visits](https://devforum.roblox.com/t/open-roblox-uiux-designer-front-page-experience-1b-visits/4996994)

*(Screenshot `sleek-game-and-roblox-ui-references-50-roblox-limited-summon-banner-screen.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/4/2/5/d/425d4a627f78c8cfe9d8a2b5f9da2536031be86c.jpeg -->

> [!example]- Spec: Roblox limited summon / gacha banner (DevForum portfolio)
> **What:** "LIMITED SUMMON" page: featured character card left, 3D characters right, summon x1 / x10 buttons, pity progress.
> **Layout:** Header with back button and currency pills. Left card: "5★ FEATURED" tag, CHARACTER NAME, tags, description, event timer, featured rewards row. Bottom: pity bar "42/80" and "38 PULLS" to guaranteed. Bottom-right: "SUMMON ×1" (dark) and "SUMMON ×10" (white) buttons with costs.
> **Palette:** `#0A0A1E` navy, `#7C3AED` purple accents, `#F97316` featured tag orange, `#FFFFFF` x10 button.
> **Type:** Heavy italic headings, small caps metadata.
> **Components:** Pity progress bar, featured card, x1/x10 buttons, event countdown.
> **Why it works:** Shows odds-relevant info (pity count) next to the buttons. For Roblox, paid random items need visible odds and must follow the platform's paid random item rules.
> **Rebuild:** Pity bar `Frame` + inner fill; show odds in a "Rates" modal; follow Roblox paid random items policy (odds shown before purchase).

Source: [Roblox DevForum: [OPEN] Roblox UI/UX Designer | Front-Page Experience / 1B+ Visits](https://devforum.roblox.com/t/open-roblox-uiux-designer-front-page-experience-1b-visits/4996994)

*(Screenshot `sleek-game-and-roblox-ui-references-51-roblox-editorial-title-screen-miners-hell.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/3/9/1/f/391fc4f0c59fec8c40e80bfba0801aa4a9bfd204.jpeg -->

> [!example]- Spec: "miner's hell" — editorial title screen (DevForum)
> **What:** A Roblox game's title screen styled like a printed zine: big italic serif title, tagline, corner icon buttons, vertical side tabs.
> **Layout:** Top debug strip in mono ("SERVER AGE [00:02:31] • PING [2] • BUILD …"). Centre: italic serif title over a striped greenish band. Four corner icon buttons (settings, community, files, info) with key letters (T, Y, G, H). Left edge: vertical tabs "invite?", "ascend?", "admin" rotated 90°. Bottom-right: font credits list.
> **Palette:** `#2E2A24` sepia ink, `#E9E2D0` paper, `#6F7F5E` muted olive bands (est.).
> **Type:** Noto Serif JP italic (title), IBM Plex Sans JP, Builder Mono, Roboto Mono (as credited on the screen).
> **Components:** Corner buttons with keyboard hints, rotated side tabs, mono status strip.
> **Why it works:** Proves Roblox UI doesn't have to be cartoon: a strict type system and 3 colours look premium.
> **Rebuild:** Roblox: side tabs `TextButton` with `Rotation = -90`; mono strip `Font.new("rbxasset://fonts/families/RobotoMono.json")`; paper texture `ImageLabel` with `ScaleType.Tile`.

Source: [Roblox DevForum: <Portfolio> ✲ UI designer & builder [5 years+ experience]](https://devforum.roblox.com/t/portfolio-%E2%9C%B2-ui-designer-builder-5-years-experience/4947719)

*(Screenshot `sleek-game-and-roblox-ui-references-52-miners-hell-settings-accordion.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/d/c/d/1/dcd109911ee07b06507487a46c84c554bd614ddf.png -->

> [!example]- Spec: "miner's hell" — settings accordion
> **What:** Settings window: collapsible categories (AUDIOVISUAL 6, GAMEPLAY 6, INTERFACE 4) with reset icons and paper-card rows.
> **Layout:** Window title `—"Settings"—` with a crossed close button. Category bars with reset left and chevron right. Rows: serif title + grey helper line + control on the right (colour swatch, toggle swatch, dropdown "Cursor / Bottom / Don't show", slider with value box). Footer: "21 shown" + "View keybinds?".
> **Palette:** `#3A352D` window, `#EFE8D6` paper rows, `#C7A2A8` dusty rose swatch, `#A6C49A` sage swatch.
> **Type:** Serif titles 18px, mono for values.
> **Components:** Accordion, inline dropdown, result counter.
> **Why it works:** Helper text on every row, grouped and collapsible: long settings lists stay usable.
> **Rebuild:** Roblox: category header toggles `Visible` of a child `Frame` with `AutomaticSize = Y`; `UIListLayout` handles reflow.

Source: [Roblox DevForum: <Portfolio> ✲ UI designer & builder [5 years+ experience]](https://devforum.roblox.com/t/portfolio-%E2%9C%B2-ui-designer-builder-5-years-experience/4947719)

*(Screenshot `sleek-game-and-roblox-ui-references-53-miners-hell-save-slots-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/b/f/1/5/bf156b53b96930b93f722334dcfa551acf90e497.png -->

> [!example]- Spec: "miner's hell" — save slots / servers
> **What:** Save-slot list: big numerals 01/02/03, slot name, made/played dates, stats, delete confirmation inline.
> **Layout:** "+ NEW SLOT?" bar; usage bar "5 USED / 15 LEFT". Each slot: huge mono numeral left, card with name, dates, stats right, "CURRENT!" green tag on the active one. A delete confirmation replaces a row ("DELETE slot? this is permanent! — do it. — no"). Footer: Rejoin server / Join public / Join private.
> **Palette:** `#EFE8D6` paper, `#2E2A24` ink, `#7DBF6E` current tag, `#3A352D` frame.
> **Type:** Thin mono numerals 40px, serif names.
> **Components:** Inline destructive confirm, capacity bar, current tag.
> **Why it works:** Deleting asks in place, with plain words, without a pop-up; slot numbers are scannable.
> **Rebuild:** Swap the row's content `Frame` for a confirm `Frame` on delete click; restore after 5 s if no answer.

Source: [Roblox DevForum: <Portfolio> ✲ UI designer & builder [5 years+ experience]](https://devforum.roblox.com/t/portfolio-%E2%9C%B2-ui-designer-builder-5-years-experience/4947719)

*(Screenshot `sleek-game-and-roblox-ui-references-54-material3blox-component-showcase-in-roblox.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/9/c/c/4/9cc49392a672eaa5152d33818cdb1d6456cb2f65.jpeg -->

> [!example]- Spec: Material3Blox — M3 Expressive components in Roblox (DevForum)
> **What:** A community Luau library reproducing Material 3 Expressive in Roblox: buttons (filled, tonal, elevated, outlined, text), sizes XS–XL, toggle buttons, icon buttons, FABs, split buttons.
> **Layout:** A desktop-style window with tabs (Actions, Navigation, Containment, Inputs, Content, Progress, Pickers, Windows, Theme) and rows of component specimens.
> **Palette:** M3 dark scheme: `#141218` surface, `#D0BCFF` primary, `#4F378B` primary container, `#CCC2DC` secondary, `#8C1D18` error container (est.).
> **Type:** Builder Sans / Roboto-like, 12–14px.
> **Components:** Pill and square-morph buttons, split buttons with a menu arrow, extended FAB "Create".
> **Why it works:** Shows that a system-level design language can be ported to Roblox for tools, admin panels and sim menus.
> **Rebuild:** Treat its source as a reference only after checking its licence on the DevForum post. Core trick: `UICorner.CornerRadius` tweened between `UDim.new(0.5,0)` (pill) and `UDim.new(0,12)` (square) on press.

Source: [Roblox DevForum: Material3Blox: An easy-to-use, Material 3 Expressive UI Library purely in LUAU](https://devforum.roblox.com/t/material3blox-an-easy-to-use-material-3-expressive-ui-library-purely-in-luau/4998977)

*(Screenshot `sleek-game-and-roblox-ui-references-55-material3blox-cards-lists-and-sheets.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/4/4/8/a/448a55d37d31a31fb88bb997f7d96f5ced1fc507.jpeg -->

> [!example]- Spec: Material3Blox — cards, list items, sheets
> **What:** Containment tab: filled/elevated/outlined cards, list items with leading icon and trailing switch, dialog/bottom sheet/snackbar triggers, static bottom sheet.
> **Layout:** Same window; cards in a row; list items stacked with connected rounded corners; buttons row; bottom sheet with a grabber.
> **Palette:** As above.
> **Type:** As above.
> **Components:** Connected list group (first/last items with larger radius), bottom sheet with grabber, snackbar.
> **Why it works:** Ready-made patterns for inventory lists and settings inside Roblox.
> **Rebuild:** Connected list: give the first item top radius 16 and the rest 4 (Roblox `UICorner` is uniform, so fake with an overlapping square `Frame` to hide the unwanted corners).

Source: [Roblox DevForum: Material3Blox: An easy-to-use, Material 3 Expressive UI Library purely in LUAU](https://devforum.roblox.com/t/material3blox-an-easy-to-use-material-3-expressive-ui-library-purely-in-luau/4998977)

*(Screenshot `sleek-game-and-roblox-ui-references-56-roblox-skill-tree-window-in-purple.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/7/0/6/e/706ecf21127e2c3605379358ad0497df645b6a88.png -->

> [!example]- Spec: Roblox "skills.exe" skill tree (DevForum)
> **What:** A retro-OS style skill tree window: category buttons left (Strength, Gun, Tech), detail panel with a loading preview and stat text, node graph right.
> **Layout:** Window with magenta title bar and min/max/close buttons. Left column 25%: category buttons + detail box ("Trigger Finger: +1.1x fire rate, −0.5s reload"). Right: nodes as rounded squares connected by elbow lines; owned nodes glow magenta, locked ones grey.
> **Palette:** `#1E1A24` window, `#D946EF` magenta (est.), `#22D3EE` cyan for a special node, `#3A3442` locked.
> **Type:** Pixel/mono font for body.
> **Components:** Node graph, elbow connectors, locked/owned/available states.
> **Why it works:** Three clear node states and a fixed detail panel make the tree readable.
> **Rebuild:** Roblox: connectors as thin `Frame`s (2px) placed between node centres (horizontal + vertical segments); state via `UIStroke.Color` and `ImageTransparency`.

Source: [Roblox DevForum: [OPEN] Jack | UX/UI Design Portfolio](https://devforum.roblox.com/t/open-jack-uxui-design-portfolio/4802188)

*(Screenshot `sleek-game-and-roblox-ui-references-57-roblox-server-announcement-toast-and-composer.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/b/0/2/6/b026d631dcbf078bfe5d16796b814aff3aa5fe89.png -->

> [!example]- Spec: Roblox server announcement banner + composer (DevForum)
> **What:** A server-wide announcement banner (top) and the admin composer (below).
> **Layout:** Banner: white rounded card with a small green "SERVER" label and a bold 2–3 line message. Composer: card with a green left accent bar and "ANNOUNCEMENT" title, close X, MESSAGE label and a large text box; more fields below (show for, send to).
> **Palette:** `#FFFFFF` cards at 95%, `#1F7A4D` green accent (est.), `#E6F2EC` mint header (est.), `#111111` text.
> **Type:** Bold sans (Builder Sans Bold) 18px message; caps labels 11px.
> **Components:** Accent bar title, labelled textarea.
> **Why it works:** Light, readable admin tool that looks like a modern web app.
> **Rebuild:** Banner via `MessagingService` broadcast → `RemoteEvent` to clients; filter the text with `TextService:FilterStringAsync` before showing.

Source: [Roblox DevForum: [For Hire] Shop & Inventory UI Scripts](https://devforum.roblox.com/t/for-hire-shop-inventory-ui-scripts/4953472)

*(Screenshot `sleek-game-and-roblox-ui-references-58-roblox-sci-fi-inventory-with-filter-panel.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/a/9/a/b/a9abc370968382d933081a124918cce3326d3d87.jpeg -->

> [!example]- Spec: Roblox sci-fi inventory + filter (DevForum)
> **What:** A sci-fi inventory with angular frames: search, tabs (Weapons, Armors), item grid with rarity borders, detail panel with stat bars, Equip/Sell, and a side Filter panel (Rarity, Types, Tags, Apply/Reset).
> **Layout:** Main window ~60% width; grid 6 columns; right detail column with item preview and 3 stat bars; floating filter panel to the right.
> **Palette:** `#1B2230` panel, `#22D3EE` cyan accent, rarity borders grey/blue/purple/yellow/orange, `#3FB950` Equip, `#F85149` Sell.
> **Type:** Montserrat Bold (shown in the designer's style guide).
> **Components:** Chamfered (cut-corner) frames, rarity borders, filter chips.
> **Why it works:** A style guide (colours, rarity scale, fonts, button states) is defined first, so every screen matches.
> **Rebuild:** Chamfered corners: 9-slice PNG with cut corners (`SliceCenter` keeps corners fixed); rarity → `UIStroke.Color` lookup table.

Source: [Roblox DevForum: [limited availability] Scripter & UI Designer](https://devforum.roblox.com/t/limited-availability-scripter-ui-designer/4915903)


## Patterns across these references

| Pattern | Seen in | Rule of thumb |
|---|---|---|
| Near-zero HUD | Monument Valley, Death Stranding race, Frontlines, Marathon | ≤ 5% of the screen; white text 11–14px with a soft shadow; no boxes |
| Mirrored top corners: goal vs progress | Stumble Guys, Royal Match, Roblox Laser Tag | Left = what to do, right = how far; same height and style |
| Status bottom-left, actions bottom-right | Marvel Rivals, THE FINALS, Jailbreak, Laser Tag | Matches thumbs on touch and the eye's last stop on PC |
| Pick 1 of N with rarity colour | Archero 2, Mini Metro, Hades (in the older note) | 2–3 options, colour + label + beam for rarity, pause gameplay while choosing |
| Shop = few items + 2 buttons | Balatro, Pokémon TCG Pocket | 4–6 offers, "Next" and "Reroll/Other", price tag on the item |
| Odds and pity next to the buy button | TCG Pocket ("Offering Rates"), DevForum summon screen | Mandatory on Roblox for paid random items (see below) |
| One identity idea everywhere | Persona (tilt), Metaphor (cropped serif), Balatro (pixel+CRT), Neon White (cards), miner's hell (paper zine) | Define it in a style guide first (fonts, 3 colours, one shape rule) |
| Live preview before Apply | DevForum settings (crosshair), Stumble Guys customise | Change shows instantly; Apply/Revert confirm it |
| Inline destructive confirm | miner's hell save slots | Replace the row with "Delete? — do it / no", no modal |
| Glass/pale chrome for loud art, dark chrome for 3D models | TCG Pocket vs DevForum loadout | Chrome contrast should be opposite to the art's loudness |

### Roblox build checklist for a premium look
- [ ] One font family (e.g. Builder Sans or Montserrat) in 3 sizes; labels uppercase 11–13px with `TextSize` fixed and `UIScale` for devices.
- [ ] 3–4 colours: background, surface, text, one accent. Rarity colours only on rarity.
- [ ] `UIStroke` 1px at 0.6–0.8 transparency instead of 3–4px black outlines (unless the style is cartoon on purpose).
- [ ] `UICorner` one radius family (e.g. 8 / 16 / pill).
- [ ] `ScreenGui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets`; HUD clear of the top-left Roblox buttons and the thumbstick/jump zones.
- [ ] Hide replaced CoreGui (`StarterGui:SetCoreGuiEnabled`), keep chat/menus reachable.
- [ ] Motion: 0.12–0.25 s `Quad`/`Back` tweens, no permanent bouncing.
- [ ] Odds UI for any paid random item, shown before purchase.

## Worked example: a clean "pick 1 of 3 upgrades" screen in Roblox

Goal: an Archero 2 / Mini Metro–style choice screen for an example roguelite obby, in a **dark premium** style (not cartoon): blurred world, three cards, rarity shown by a top bar + glow + label, keyboard/gamepad/touch friendly. Tokens: overlay `#05060A` at 35% transparency, card `#14161F`, text `#F2F3F7` / `#9AA0AE`, rare `#3B82F6`, epic `#A855F7`, legendary `#F5B700`.

**Layout:** cards 240x320 px at 1080p, 24 px gap, centred; title 28 px above; `UIScale` = viewport height / 1080 (min 0.6). On phones the three cards shrink rather than wrap.

**LocalScript in StarterPlayerScripts (Luau, client-only UI; the server must validate the chosen upgrade). Not run — check before use.**

```lua
--!strict
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local chooseRemote = ReplicatedStorage:WaitForChild("ChooseUpgrade") :: RemoteEvent

type Upgrade = { id: string, name: string, desc: string, rarity: "Rare" | "Epic" | "Legendary" }

local RARITY_COLOR = {
	Rare = Color3.fromHex("#3B82F6"),
	Epic = Color3.fromHex("#A855F7"),
	Legendary = Color3.fromHex("#F5B700"),
}
local FONT = Font.new("rbxasset://fonts/families/Montserrat.json", Enum.FontWeight.Bold)
local FONT_BODY = Font.new("rbxasset://fonts/families/Montserrat.json", Enum.FontWeight.Medium)

local function make(className: string, props: { [string]: any }, children: { Instance }?): Instance
	local inst = Instance.new(className)
	for k, v in props do (inst :: any)[k] = v end
	for _, c in children or {} do c.Parent = inst end
	return inst
end

local function buildCard(upgrade: Upgrade, order: number, onPick: (Upgrade) -> ()): GuiButton
	local color = RARITY_COLOR[upgrade.rarity]
	local card = make("TextButton", {
		Name = upgrade.id, LayoutOrder = order, AutoButtonColor = false, Text = "",
		Size = UDim2.fromOffset(240, 320), BackgroundColor3 = Color3.fromHex("#14161F"),
	}, {
		make("UICorner", { CornerRadius = UDim.new(0, 16) }),
		make("UIStroke", { Color = color, Thickness = 1, Transparency = 0.55, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }),
		make("Frame", { Name = "RarityBar", Size = UDim2.new(1, -32, 0, 4), Position = UDim2.fromOffset(16, 16), BackgroundColor3 = color, BorderSizePixel = 0 },
			{ make("UICorner", { CornerRadius = UDim.new(1, 0) }) }),
		make("TextLabel", { Name = "Rarity", Text = string.upper(upgrade.rarity), FontFace = FONT, TextSize = 12, TextColor3 = color,
			BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 32), Size = UDim2.new(1, -32, 0, 16), TextXAlignment = Enum.TextXAlignment.Left }),
		make("TextLabel", { Name = "Title", Text = upgrade.name, FontFace = FONT, TextSize = 22, TextColor3 = Color3.fromHex("#F2F3F7"),
			BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 200), Size = UDim2.new(1, -32, 0, 28), TextXAlignment = Enum.TextXAlignment.Left }),
		make("TextLabel", { Name = "Desc", Text = upgrade.desc, FontFace = FONT_BODY, TextSize = 14, TextWrapped = true, TextColor3 = Color3.fromHex("#9AA0AE"),
			BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 232), Size = UDim2.new(1, -32, 0, 64),
			TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top }),
	}) :: TextButton

	local stroke = card:FindFirstChildOfClass("UIStroke") :: UIStroke
	local cardScale = make("UIScale", { Scale = 0.9, Parent = card }) :: UIScale -- UIListLayout owns Position, so animate scale
	local hoverIn = TweenInfo.new(0.12, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	local function focus(on: boolean)
		TweenService:Create(stroke, hoverIn, { Transparency = on and 0 or 0.55, Thickness = on and 2 or 1 }):Play()
		TweenService:Create(cardScale, hoverIn, { Scale = on and 1.03 or 1 }):Play()
	end
	card.MouseEnter:Connect(function() focus(true) end)
	card.MouseLeave:Connect(function() focus(false) end)
	card.SelectionGained:Connect(function() focus(true) end)   -- gamepad
	card.SelectionLost:Connect(function() focus(false) end)
	card.Activated:Connect(function() onPick(upgrade) end)
	return card
end

local function showChoice(options: { Upgrade })
	local blur = Instance.new("BlurEffect"); blur.Size = 0; blur.Parent = Lighting
	TweenService:Create(blur, TweenInfo.new(0.25), { Size = 16 }):Play()

	local gui = make("ScreenGui", { Name = "UpgradeChoice", ResetOnSpawn = false, ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets, DisplayOrder = 10 }) :: ScreenGui
	local overlay = make("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("#05060A"), BackgroundTransparency = 0.35, Parent = gui }) :: Frame
	make("TextLabel", { Text = "Choose an upgrade", FontFace = FONT, TextSize = 28, TextColor3 = Color3.fromHex("#F2F3F7"), BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 0.5, -184), Size = UDim2.fromOffset(600, 36), Parent = overlay })
	local row = make("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(3 * 240 + 2 * 24, 320), Parent = overlay }, {
		make("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 24), SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local scale = make("UIScale", { Parent = overlay }) :: UIScale
	local function rescale()
		local cam = workspace.CurrentCamera
		scale.Scale = math.max(0.6, cam.ViewportSize.Y / 1080)
	end
	rescale()
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(rescale)

	local picked = false
	local function onPick(u: Upgrade)
		if picked then return end
		picked = true
		chooseRemote:FireServer(u.id) -- server checks u.id was really offered to this player
		TweenService:Create(blur, TweenInfo.new(0.2), { Size = 0 }):Play()
		task.delay(0.2, function() gui:Destroy(); blur:Destroy() end)
	end

	for i, u in options do
		local card = buildCard(u, i, onPick)
		card.Parent = row
		-- staggered entrance: scale 0.9 -> 1 and fade in (Position is owned by UIListLayout)
		card.BackgroundTransparency = 1
		local cardScale = card:FindFirstChildOfClass("UIScale") :: UIScale
		task.delay((i - 1) * 0.05, function()
			local info = TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
			TweenService:Create(cardScale, info, { Scale = 1 }):Play()
			TweenService:Create(card, info, { BackgroundTransparency = 0 }):Play()
		end)
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	game:GetService("GuiService").SelectedObject = row:FindFirstChild(options[2] and options[2].id or options[1].id) :: GuiObject?
end

-- Example call (normally triggered by a RemoteEvent from the server with the offered options):
-- showChoice({
--   { id = "dash", name = "Double Dash", desc = "Dash twice before landing.", rarity = "Rare" },
--   { id = "shield", name = "Bubble Shield", desc = "Block one hit every 20 s.", rarity = "Epic" },
--   { id = "time", name = "Slow Time", desc = "Hold to slow the world by 50% for 3 s.", rarity = "Legendary" },
-- })
return showChoice
```

Note: `UIListLayout` owns each card's `Position`, so hover and entrance animate a `UIScale` instead. The server must re-check that the chosen `id` was one of the options it sent.

**Godot 4 sketch of the same screen:** a `CanvasLayer` → `ColorRect` (overlay) → `CenterContainer` → `HBoxContainer` (separation 24) with three `Button` cards using a `StyleBoxFlat` (bg `#14161F`, corner radius 16, border 1px in the rarity colour, `border_blend` off); focus/hover `StyleBoxFlat` with border 2px; `get_tree().paused = true` while open, with the `CanvasLayer` set to `process_mode = PROCESS_MODE_ALWAYS`.

**Unity sketch:** Screen Space – Overlay canvas, `CanvasScaler` (Scale With Screen Size, 1920x1080, match 0.5), `HorizontalLayoutGroup` spacing 24, card prefab with `Image` (9-slice rounded sprite), `Outline` or a separate border image tinted by rarity; `Time.timeScale = 0` while open and tween with unscaled time.

**Definition of done:** works with mouse, touch and gamepad (`GuiService.SelectedObject` set to the middle card on open); text stays inside cards at 0.6 scale; the server validates the choice; the screen can't be opened twice; colour is never the only rarity cue (label text present).

## Pitfalls

| Pitfall | Fix |
|---|---|
| Copying marketing screenshots including the captions and character art | Rebuild only the in-game UI; check gameplay videos for the real layout |
| Thick black outlines + gradients + glow on everything | Pick one: outline (cartoon) or glow (sci-fi) or flat (editorial). Premium usually = flat + 1px stroke |
| HUD in the thumb zones on mobile Roblox | Respect the reserved thumbstick (bottom-left) and jump (bottom-right) zones; put extra buttons in an arc above jump |
| Centre-screen pop-ups during play | Use corner toasts; only modal for choices that pause the game |
| Rarity shown only by colour | Add the rarity word and a shape/beam; colour-blind players need it |
| Different fonts per screen | One family, three sizes; a display font only for titles |
| Gacha/summon screens without odds | Roblox requires the actual numerical odds before purchase for paid random items (including luck boosts and pity); check the current policy page |
| Using `Scale` sizes for text-heavy panels | Use `Offset` sizes + one `UIScale`, so text and padding scale together |
| DevForum portfolio UI copied into a commercial game | It belongs to its designer; use it as structure inspiration or hire/licence it |
| Steam/App Store art reused in a thumbnail | Never: copyrighted. Make your own art |

## FAQ

**What makes a Roblox UI look "premium" rather than "simulator"?** Fewer colours, one font family, thinner strokes, more empty space and smaller labels. Compare the DevForum loadout/settings screens and the Laser Tag sample with the cartoon packs in [[Roblox UI References]]; both are valid, but they target different audiences.

**Where should the HUD go on mobile Roblox?** Top-centre for objectives, top corners for timers/scores, bottom-left above the thumbstick for player info, an arc above the jump button for actions. Use the docs image in this note (touch reserved zones) as the keep-out map.

**How many items should a shop show at once?** 4–8 offers is the calm range (Balatro shows 2 jokers + 2 packs). Use tabs or pages for more, as in the DevForum loadout grid.

**Do I need to show odds for eggs/crates/summons on Roblox?** Yes for paid random items (direct or indirect Robux). Show every outcome's percentage before purchase and update boosted odds live; also check `PolicyService` restrictions (for example UK under-18 access). See [[Monetisation Policy, Safety and Age Rules]].

**Which of these styles suits a young audience?** Royal Match, Stumble Guys, Archero 2 and Pokémon TCG Pocket (bright, rounded, big buttons). Editorial (miner's hell), Persona/Metaphor and Marathon styles suit older players.

**How do I make a stylised menu system like Persona or Metaphor?** Define the "grammar" once: giant title cropped by the screen edge, a left list, a right art panel, one accent colour, one rotation angle. Build a single template and reuse it for every menu (Party, Equipment, Settings).

**Can I use Material 3 in a Roblox game?** Yes for tool-like or admin UIs; the DevForum Material3Blox library shows it is possible. Check its licence before using the code.

**Godot or Unity equivalents of `UIStroke`/`UICorner`?** Godot: `StyleBoxFlat` (border width, corner radius). Unity uGUI: rounded 9-slice sprites plus `Outline`, or UI Toolkit USS `border-radius` / `border-width`.

## Unverified / changes fast
- Store screenshots (App Store, Steam, Roblox thumbnails) are replaced by developers at any time; the URLs may stop matching what is described. All were checked loading on 2026-11-30.
- Roblox paid random items rules changed in 2026 (reported global rollout of percentage odds for every outcome summing to 100%, per a 2026-06 news report); confirm on the Creator Hub policy page before shipping.
- Fonts named in specs ("Builder Sans", "Montserrat", "Belwe", "m6x11") are identifications by eye or from on-screen credits; marked where the screen itself credits them (miner's hell).
- Marathon (Bungie) HUD details are from its Steam store screenshot; the shipped HUD may differ.
- "(est.)" hex values are eyeballed.

## Real-world references
- Roblox Creator Docs UI design curriculum (Laser Tag sample): choose an art style, wireframe your layouts, implement designs in Studio.
- Roblox Creator Hub: paid random items policy; `PolicyService:GetPolicyInfoForPlayerAsync` (`ArePaidRandomItemsRestricted`).
- Game UI Database (gameuidatabase.com) and Interface In Game (interfaceingame.com) for full menu flows of Persona 5, Metaphor, Hades II and others (see [[UI Inspiration Galleries]]).
- [[Game UI Implementation in Engines]] for Godot/Unity/Roblox implementation details; [[Game Feel and Juice]] for motion.

## Sources
- App Store listings via the iTunes Search API (mobile game screenshots), checked 2026-11-30.
- Steam Store API `appdetails` (PC screenshots for Persona 5 Royal, Metaphor: ReFantazio, Marvel Rivals, THE FINALS, Hi-Fi RUSH, Hades II, Balatro, DEATH STRANDING DIRECTOR'S CUT, Marathon, Neon White), checked 2026-11-30.
- Roblox Games API and Thumbnails API (experience thumbnails for Jailbreak and Frontlines), checked 2026-11-30.
- [Roblox Creator Docs: UI design curriculum](https://create.roblox.com/docs/tutorials/curriculums/user-interface-design) and its pages; source Markdown on [GitHub: Roblox/creator-docs](https://github.com/Roblox/creator-docs), checked 2026-11-30.
- [Roblox Creator Docs: Paid random items](https://create.roblox.com/docs/production/monetization/paid-random-items) — odds disclosure rules, checked 2026-11-30.
- [Roblox DevForum: Update on paid random items restriction for UK users under 18](https://devforum.roblox.com/t/update-on-paid-random-items-restriction-for-uk-users-under-18/3072183) — `ArePaidRandomItemsRestricted`, checked 2026-11-30.
- [TechTimes: Korea's loot box rules push Roblox to disclose item odds worldwide](https://www.techtimes.com/articles/319148/20260626/koreas-loot-box-rules-push-roblox-disclose-item-odds-worldwide.htm) — 2026 policy change report, checked 2026-11-30.
- Roblox DevForum portfolio and resource posts (linked under each image), checked 2026-11-30.

## Related
- [[UI References MOC]]
- [[Roblox UI References]] · [[Mobile Game UI References]] · [[Game HUD References]] · [[Game Menus Shops and Inventory References]]
- [[Sleek Mobile App UI References]] · [[Discord Bot Dashboard and Website UI References]]
- [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game Input and Readability]] · [[Game Feel and Juice]]
- [[Game UI Implementation in Engines]] · [[UI Development]] · [[Performance, Streaming and Mobile]]
- [[Monetisation Policy, Safety and Age Rules]] · [[Monetisation]]
