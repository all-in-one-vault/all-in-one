---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [ui-reference, moc]
source: claude-chat
cssclasses: [sec-uiref]
type: moc
summary: "Map of the UI References section: 24 notes, 730+ reference images each with a written design spec (layout, hex palette, type, components, rebuild hints), build paths per screen type and a palette index."
use-when: ["starting any UI for an app, website, tool or game", "finding a reference for a specific screen (shop, HUD, settings, paywall, landing page)", "picking a colour palette from a proven reference", "finding where to look for more references"]
level: beginner
---

# UI References MOC

A visual reference library for app, web, desktop and game UI, with a focus on Roblox and gaming utilities. Images are saved locally in `Attachments/UI References/` (saved 2026-11-27), so they keep working offline. Every image has a source link, the original image URL in a hidden comment, and (since 2026-11-28) a **written spec** in a collapsed `Spec` callout, so AI tools that cannot see images can rebuild the design from text.

> [!summary] TL;DR
> - 24 notes, about 740 images (about 460 saved locally; 159 added earlier on 2026-12-01 and 118 more in a second batch the same day, as remote embeds awaiting download), each with a written spec, plus image-free specs of well-known apps (desktop, tray, settings, dashboards).
> - Each spec gives: What, Layout, Palette (hex with roles), Type, Components, Why it works, Rebuild (CSS/Tailwind, WPF/WinUI, Roblox UI).
> - Hex values were measured from the images where possible; small accents are marked "est.".
> - Start with the note for your screen type below, then the palette index at the bottom.
> - Each note includes a full **worked example** (layout grid, tokens, components, code) adapted to varied example apps (a game-clip recorder tray panel, a site health dashboard, a habit-tracker paywall, a screenshot tool's download page, a recipe app's share card, Roblox simulator screens), plus FAQ and real-world references (2026-11-28).

## Start here
1. Read this MOC's "If you are designing X" list and open the matching note.
2. Open the collapsed `Spec` callouts in that note; pick 2–3 references and combine their layout with one palette.
3. Check the note's "Patterns across these references" table and "Pitfalls".
4. Need more examples? Go to [[UI Inspiration Galleries]].
5. Then build with the guides in [[UI Design MOC]] (for example [[Visual Design Fundamentals]], [[Design Systems and Tokens]], [[Game UI Implementation in Engines]]).

## Notes in this section

| Note | One-line summary |
|---|---|
| [[UI Inspiration Galleries]] | Where to find more references (Mobbin, Refero, ScreensDesign, Lapa Ninja, Game UI Database, Interface In Game, DevForum, Figma Community), free vs paid, how to search, how to write a spec. 8 images. Worked example: Mobbin-style OG share card for an example recipe web app (HTML/CSS). |
| [[Mobile App UI References]] | 17 mobile app concepts: onboarding, dashboards, paywalls, settings, profiles, with SwiftUI/Compose/MAUI/CSS hints. Worked example: honest trial paywall ("Go Pro" for a habit tracker) in Tailwind. |
| [[Web and SaaS UI References]] | 17 landing pages and SaaS dashboards (14 saved images with specs, 3 external). Worked example: Enclose-style download page for an example screenshot tool in Tailwind. |
| [[Desktop and Tray App UI References]] | No images: written specs of Windows 11 Fluent, tray flyouts, PowerToys, Raycast, Linear, Arc, Discord, Steam, NVIDIA App, Razer Synapse, Xbox Game Bar, RTSS, 1Password, Bitwarden. Worked example: Quick Settings-style tray flyout for an example game-clip recorder (WPF XAML + C#). |
| [[Dashboard and Settings Screen References]] | No new images: settings and dashboard specs (macOS, VS Code, Discord, Steam, Linear, Stripe, Vercel, NZXT CAM, game options), index of saved settings/dashboard images, per-game profile and site health blueprints. Worked example: site health dashboard (WPF XAML). |
| [[Game HUD References]] | 23 in-play HUDs: health, abilities, timers, pings, hit feedback, sci-fi FUI, with overlay notes. Worked example: HUD Clock concept as a Roblox event timer (Luau). |
| [[Game Menus Shops and Inventory References]] | 24 main menus, stores, battle passes, upgrade trees and inventories from PC/console games. Worked example: Hades Mirror of Night as a neon Roblox upgrades window (Luau). |
| [[Mobile Game UI References]] | 28 casual/F2P screens: Clash Royale, Brawl Stars, Genshin, Playrix, concepts and Figma kits. Worked example: Clash Royale chest reveal as a Roblox egg-hatch results screen (Luau). |
| [[Sleek SaaS and Web App UI References]] | 59 in-app screens from products praised for sleek UI (Linear, Vercel, Cursor, Resend, Clerk, Supabase, Cal.com, Dub, Attio, Mercury, Neon, Plane): dashboards, sidebars, ⌘K palettes, tables, forms, settings, empty states, onboarding, auth. Worked example: Vercel-style dark settings cards with type-to-confirm delete (Tailwind). |
| [[Sleek Landing Page and Marketing Site References]] | 58 marketing-site references: dark and light heroes, live demos, bento grids, 13 pricing pages, testimonials, changelog, CTAs, footers, full-page section rhythm. Worked example: dark-glow hero + inverted pricing card (Tailwind). |
| [[Sleek Desktop App UI References]] | 39 desktop images: Windows 11 Fluent materials and geometry, WinUI Gallery, Files, DevToys, Flow Launcher, tray flyouts (EarTrumpet, Twinkle Tray, Cap), Ice, Stats, Notion Calendar, Zed, Warp, Things, 1Password 8, Dia. Worked example: Acrylic tray flyout with Fluent motion (WinUI 3). |
| [[What Makes a UI Feel Sleek - Patterns and Recipes]] | The rules behind all of the above: spacing, type pairings, neutral + one accent, dark-mode depth, borders vs shadows, radius, density, motion timings, glass, keyboard-first, skeletons, micro-interactions; CSS, Tailwind v4 and XAML recipes; sleek-vs-cheap table. |
| [[Roblox UI References]] | 38 Roblox simulator/tycoon shops, gamepass stores, rebirth, codes, daily rewards, HUD buttons, menus, portfolios. Worked example: free-pack gamepass shop restyled galaxy/neon, with Owned state (Luau). |
| [[Sleek Mobile App UI References]] | 57 shipped, award-level mobile apps (Flighty, Opal, Oura, WHOOP, Copilot, Revolut, Airbnb, Linear, Craft, Duolingo…) plus official iOS 26 Liquid Glass and Material 3 Expressive images, with specs. Worked example: sleep-score home in SwiftUI (glass fallback), Compose and Tailwind. |
| [[Sleek Game and Roblox UI References]] | 58 clean, premium game screens: mobile menus/shops/HUDs (TCG Pocket, Balatro, Mini Metro, Archero 2), stylish PC menus (Persona 5 Royal, Metaphor, Hades II, Marathon) and Roblox UIs (Laser Tag sample, Jailbreak, Frontlines, DevForum designers). Worked example: dark "pick 1 of 3 upgrades" screen in Luau. |
| [[Discord Bot Dashboard and Website UI References]] | 32 bot dashboards (Circle, Wick, Statbot, BotGhost, Tickets), bot site banners and in-Discord message designs (Components V2, modals, selects, store/SKU cards), plus image-free specs for server picker, leaderboard and premium pages. Worked example: module grid (React/Tailwind) + Components V2 welcome message (discord.js). |
| [[Terminal and TUI App UI References]] | 44 terminal/TUI screens: lazygit/lazydocker, btop, bottom, k9s, gitui, Charm (Glow, Gum, Huh, Lip Gloss, Crush), Textual/Rich, Ratatui, Posting, Helix, Zellij, file managers, log/diff/history tools, opencode. Worked examples: Bubble Tea v2 service-health TUI; Textual dataset browser. |
| [[AI Chat and Assistant Interface References]] | 32 AI chat/agent/answer-engine screens: Open WebUI, LobeHub, Chatbot UI, NextChat, text-generation-webui, DocsGPT, Open Canvas, Morphic, Scira, Chatbox, Ollama clients, macOS native clients, multi-model compare, RAGFlow, A1111/ComfyUI/Invoke. Worked examples: recipe-app chat panel (React/Tailwind); Discord `/ask` bot. |
| [[Browser Extension UI References]] | 42 extension screens: toolbar popups (uBlock Origin, Dark Reader, Bitwarden, AdGuard, NoScript), sidebars, injected UI (Grammarly, LanguageTool, SponsorBlock, Immersive Translate), new-tab pages, options pages, DevTools panels, store images; popup size limits. Worked examples: reading-time popup + side panel (MV3, React); Shadow-DOM injected button. |
| [[Game Launcher, Library and Mod Manager UI References]] | 41 launcher/library/mod-manager/10-foot screens: Heroic, itch, GameHub, Faugus, Rare, Bottles, Watt Toolkit, DuckStation, r2modman, GDLauncher, XMCL, Limo, Ludusavi, RetroDECK, OpenGamepadUI, RetroArch, Pegasus. Worked examples: WPF virtualised cover grid; Godot 4 couch-mode carousel. |
| [[Media Player and Streaming App UI References]] | 34 music/video/podcast screens: Feishin, Supersonic, Navidrome, Tauon, Nuclear, Harmonoid, Spotube, Namida, Finamp, Musify, AntennaPod, Findroid, Streamyfin, Fladder, Jellyfin Desktop, Stremio, IINA, LibreTube: player bars, mini-players, now-playing, lyrics, queues, library grids, video detail pages. Worked examples: podcast player bar (React/Tailwind); Roblox radio panel (Luau). |
| [[Documentation Site and Developer Portal UI References]] | 31 docs sites: Starlight showcase (Cloudflare, Netlify, Biome, SST, sharp, OpenAI Agents SDK, Kinde…), Docusaurus showcase (Jest, Redux, Home Assistant, Ionic, Hasura…), Furo, PyData, Material for MkDocs, Fumadocs, Redoc, Outline. Worked examples: Starlight site for a CLI; Discord bot command reference (React). |
| [[E-commerce Storefront, Product Page and Checkout UI References]] | 25 commerce screens: Spree, Saleor, Medusa B2B, Your Next Store, Aimeos, Bagisto, EverShop, PrestaShop, Stripe Checkout samples, Sanity + Shopify, UnoPim, Shopware; UK/US/EU price-display table. Worked examples: buy box + cart drawer (React); ticket checkout summary (SwiftUI). |
| [[Creative Tool and Editor UI References]] | 28 editor screens: Penpot, Excalidraw, Pixelorama, GIMP, Friction, Rnote, Xournal++, Shotcut, Olive, LosslessCut, OBS, Zrythm, LMMS, Ardour, Tooll3, Natron, Godot, Blender, darktable, PhotoPrism, Immich. Worked examples: resizable editor shell (React); Godot editor plugin dock (GDScript). |

Every note now also has a `## FAQ` (6–10 questions) and a `## Real-world references` list pointing at the Reference Library and primary design-system docs (added 2026-11-28).

## Reference Library pointers
The UI references show what screens look like; these Reference Library and UI Design notes say how they must behave and be built:
- [[Screen Blueprints - Common App and Web Screens]] — 18 screen blueprints (settings, onboarding, sign-in, licence activation, pricing, dashboard, list → detail, admin table, tray flyout, Roblox main menu, shop, inventory, settings). Pair each with the matching note above.
- [[UI Component Behaviour Specs - Inputs and Selection]] — buttons, switches, sliders, selects, radio groups, hotkey recorder, colour picker.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, dialogs, drawers, toasts, command palette, data grid, carousel, empty states.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — app shell, KPI tile spec, settings page, tray popup, overlay widget.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — ready token files (CSS, Tailwind v4, WinUI 3, WPF, Roblox Luau) to drop any palette from this section into.
- [[Reference Library MOC]] — the rest of the Reference Library (repos, case studies, official docs directory).

## If you are designing X, look at …
- **A Roblox simulator UI (shop, rebirth, codes, daily reward):** [[Roblox UI References]] for frames and buttons → [[Mobile Game UI References]] (Brawl Stars shop and pass, Clash Royale deals) for polish → [[Game Menus Shops and Inventory References]] (Hades Mirror of Night for upgrades, Fortnite shop) → HUD layout in [[Game HUD References]].
- **A Roblox HUD:** [[Roblox UI References]] (left-rail HUD buttons, toasts) + [[Game HUD References]] (corners for status, centre clear).
- **A game shop or battle pass (any engine):** [[Game Menus Shops and Inventory References]] + [[Mobile Game UI References]].
- **A game settings/options menu:** [[Dashboard and Settings Screen References]] (game options pattern, Roblox settings) + the Roblox settings panel spec in [[Roblox UI References]].
- **A Windows tray utility or gaming companion app:** [[Desktop and Tray App UI References]] (Fluent window, tray flyout, NVIDIA App) → [[Dashboard and Settings Screen References]] (per-game profile page) → [[Web and SaaS UI References]] for the download page.
- **An FPS or stats overlay:** [[Desktop and Tray App UI References]] (RTSS, Steam overlay, Xbox Game Bar) + [[Game HUD References]] (corner stat placement).
- **A security or list/detail app (password tools, 2FA, notes):** [[Desktop and Tray App UI References]] (1Password, Bitwarden 3-pane) + [[Dashboard and Settings Screen References]] (health dashboard with fix-list) + user-management table in [[Web and SaaS UI References]].
- **A mobile app (onboarding, paywall, settings):** [[Mobile App UI References]], then [[UI Inspiration Galleries]] (Mobbin, ScreensDesign) for shipped flows.
- **A landing, download or pricing page:** [[Web and SaaS UI References]].
- **An admin or analytics dashboard:** [[Web and SaaS UI References]] (Finexy, user management, Inntegrate) + [[Dashboard and Settings Screen References]] (Stripe, Vercel).
- **A launcher or command palette:** [[Desktop and Tray App UI References]] (Raycast, PowerToys, Linear ⌘K).
- **A CLI or terminal UI:** [[Terminal and TUI App UI References]] (dashboards, list+preview, inline prompts) → rules in [[Terminal and TUI Interface Design]].
- **An AI chat, assistant or agent screen:** [[AI Chat and Assistant Interface References]] → behaviour in [[UX Patterns for AI Features]].
- **A browser extension (popup, side panel, injected UI, store images):** [[Browser Extension UI References]] → [[Browser Extensions Build Guide]].
- **A game launcher, library, mod manager or controller "big picture" mode:** [[Game Launcher, Library and Mod Manager UI References]] → [[Game Input and Readability]].
- **A music, video or podcast player (or an in-game radio):** [[Media Player and Streaming App UI References]] → [[Loading, Progress and Perceived Performance]].
- **A documentation site, developer portal or command reference:** [[Documentation Site and Developer Portal UI References]] → [[Documentation for Solo Products]].
- **An online shop, product page, cart or checkout:** [[E-commerce Storefront, Product Page and Checkout UI References]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
- **An editor (canvas, timeline, node graph, level editor) or photo library:** [[Creative Tool and Editor UI References]] → [[Undo Redo and Command History]].

## Suggested path for a Roblox simulator UI
1. Pick a frame and button style: [[Roblox UI References]] (kits and packs) plus [[Mobile Game UI References]] (Supercell and Playrix polish).
2. Build the shop and gamepass store: the Roblox shops section, then compare with the Fortnite and Brawl Stars shops.
3. Build rebirth and upgrades: the Roblox rebirth sketches plus the Hades Mirror of Night in [[Game Menus Shops and Inventory References]].
4. Build daily rewards and passes: the Roblox daily reward designs plus the Brawl Pass and Genshin rank rewards.
5. Lay out the HUD: [[Game HUD References]] (corners for status, keep the centre clear).

## Patterns shared across the whole section
- **One accent for action.** Every strong reference saves its brightest colour for the primary button or active state.
- **Status in corners, centre clear** (HUDs, overlays); **hero number on top, details below** (dashboards, mobile apps).
- **Cartoon game UI = thick dark outline (3–4px) + bevel (darker bottom edge) + heavy rounded font**; Roblox: `UIStroke` + `UIGradient` + GothamBlack/FredokaOne.
- **States shown side by side:** claimed / claimable / locked (rewards), owned / buy / maxed (upgrades), active / inactive (tables).
- **Real product in the hero** for landing pages; game art does the work in launchers and shops.

## Palette index
Main colours per reference (background or surface first, then accents). Full roles and extra colours are in each spec. "est." values are eyeballed accents.

### Roblox UI References
| Reference | Main colours |
|---|---|
| 01 Cartoony orange shop | `#FE8C0F` `#B16925` `#FFFFFF` `#E8343C` |
| 02 Yellow gamepass store | `#F2C81E` `#1193DB` `#E81C1C` `#7CFF5A` |
| 03–04 Bridge of Doom frame and button | `#FBFBFB` `#CDCDCD` `#5BE01E` `#1A1A1A` |
| 05–06 Yellow cosmetic shop | `#FED78F` `#2FC77A` `#E8343C` `#7B3FD8` |
| 07 Dark crate shop | `#1E1E1E` `#F5C518` `#5BD8D0` |
| 08 Red/green tycoon shop | `#C53231` `#252423` `#33D14F` `#EAEAEA` |
| 09 Rebirth path | `#005EB6` `#0A6DC8` `#3DCB4A` `#F04848` |
| 10–12 Glass codes / rebirth / store | `#5AD0F0` `#B6ECFB` `#6BE36B` `#B8F55A` |
| 13 Angular codes + octagon HUD | `#2F6FE0` `#2FB84A` `#F5A623` `#0E1430` |
| 14 Worlds menu | `#954B91` `#F5A020` `#6A4FD8` `#2FB84A` |
| 15–16 Clean daily reward, rules panel | `#3A3A39` `#4B4B4B` `#2F4A35` |
| 17 HUD button column | `#2D9CF0` `#22B14C` `#E8C41A` `#E04646` |
| 18 Achievements frame | `#F0E13D` `#AEA00A` `#22C55E` `#E53935` |
| 19 Blue shop | `#31BEFC` `#1B5E85` `#E8262C` |
| 20 Matte asset pack | `#F5F4E7` `#0C0603` `#2FB84A` `#D32F2F` |
| 21–22 General UI Kit | `#E0533A` `#5CD43A` `#2E86DE` `#3A3F4A` |
| 23 Settings + HUD | `#FFFFFF` `#2E86DE` `#22C55E` `#E53935` |
| 24–25 Trade Tower 2 | `#2D334B` `#343C57` `#F0506E` `#A855F7` |
| 26 Bee HUD | `#2D2B24` `#F5A623` `#3D8CE8` |
| 27 Cafe title screen | `#F8A346` `#E68C2D` `#FFFFFF` |
| 28–29 Pickaxe Legends HUD, forge reveal | `#3B2A55` `#8A6BC9` `#F5C518` `#EBC467` |
| 30–31 Tycoon cash shop, workers | `#98986D` `#EFF542` `#5B6EE1` `#D9465A` |
| 32 Top Driving | `#232323` `#1EE05A` `#F5D90A` |
| 33 FPS menu | `#000000` `#D0202E` `#1E0A0C` |
| 34 Site-14 lobby | `#090908` `#131313` `#4B4B4B` |
| 35 Glass toasts | `#201D1C` `#7EE787` `#F5E663` `#F25C5C` |
| 36 Fantasy RP HUD | `#3C3C3C` `#C0C0C0` `#C62828` `#1E5BD8` |
| 37 Cone Rush loading screen | `#FFD23F` `#1E3A8A` `#F5B700` |
| 38 Figma kit cover | `#EFF6FF` `#A7F3D0` `#34C759` `#E5484D` |

### Mobile Game UI References
| Reference | Main colours |
|---|---|
| Clash Royale main menu / level up | `#246E97` `#15456B` `#FFB300` `#F5C542` |
| Clash Royale chest reward / daily deals | `#0D2F4C` `#3E7FA9` `#F70051` `#F2C230` |
| Clash Royale battle deck | `#584139` `#3F6382` `#4CC23A` `#9B4DDB` |
| Brawl Stars lobby / shop | `#FBA35A` `#0361E4` `#FFD33D` `#E8413B` |
| Brawl Stars pass / collect | `#3D0FA9` `#670FDA` `#F5B400` `#018BFB` |
| Genshin shop / wish / rank | `#F8F4EB` `#1C1C21` `#D3BC8E` `#7FE3FF` |
| Playrix duel / World Cup / Gardenscapes | `#2A6BDA` `#BD6843` `#F28A2E` `#4CC23A` |
| Urbański ability picker | `#314146` `#3E3430` `#C8A060` |
| Slice Ninja / Pirate board | `#B5E1D2` `#2F6E6A` `#F3DCAD` `#F2B632` |
| Coin and gem bundle shops | `#1C2736` `#F4C022` `#240BCA` `#3DD13D` |
| Leather coin shop / Wood Nuts | `#7F3A39` `#F6D39C` `#A86835` `#2DBE3C` |
| Brawl Stars 2024 cover / Figma kit | `#F11818` `#175A99` `#1A6AED` `#A51546` |
| Miracle Farm / BunBun / Sakumon / Raid Rush | `#2B2F3A` `#15B4C3` `#24B6EB` `#421052` |

### Game Menus Shops and Inventory References
| Reference | Main colours |
|---|---|
| Doom Eternal menu | `#1D2520` `#644D3E` `#7A8F2E` `#F26A1B` |
| Hades menu / shop / Mirror / boons | `#09080C` `#302C2F` `#C9A44C` `#9B4DFF` |
| Overwatch 2 menu / pass | `#1D1F28` `#6F86A6` `#FFB400` `#F06414` |
| Zelda shop / inventory | `#1B1C13` `#061508` `#2EC23A` `#2E8BFF` |
| Fortnite shop / pass | `#17141D` `#122150` `#2F7FD8` `#FFE22E` |
| Apex store / pass | `#242328` `#151525` `#DA292A` `#F5B800` |
| Valorant arsenal | `#3A3D45` `#737A8D` `#FF4655` `#ECE8E1` |
| Animal Crossing shop | `#FFFBE5` `#463519` `#BB8555` `#2BB5C9` |
| Stardew shop / inventory | `#371E10` `#A36D3F` `#F3C076` `#05342E` |
| Cyberpunk perks / inventory | `#060C12` `#28141B` `#FF5A4E` `#5EF6FF` |
| Spider-Man 2 tree | `#000E25` `#35303E` `#FF8A1F` `#2FB7FF` |
| Hollow Knight charms | `#000000` `#4C4D4E` `#FFFFFF` `#7AA0C8` |
| Dark fantasy / glass / Moon Tribe concepts | `#060606` `#14151C` `#F2C200` `#E2343F` |

### Game HUD References
| Reference | Main colours |
|---|---|
| Hades fight / calm | `#364E3E` `#C8202A` `#E8B84A` `#F2E9D8` |
| Doom summary | `#010101` `#B4E61E` `#F07A1E` `#B0285E` |
| Hollow Knight | `#000000` `#1D3153` `#F4F4F4` |
| Apex ping wheel / quick swap | `#352F2B` `#1E1E1E` `#F2A71B` `#E8402A` |
| Valorant buy phase / headshot | `#0F1923` `#4BE3B0` `#FF4655` `#ECE8E1` |
| Fortnite build / kill | `#0F5415` `#5BD43B` `#3EA6FF` `#9D4DDB` |
| Rocket League 30s / garage | `#3F3734` `#0B1E30` `#2F6FE0` `#F07A1E` |
| LoL scoreboard | `#010A13` `#C8AA6E` `#F0E6D2` `#E84057` |
| Zelda BotW | `#667852` `#E8303A` `#F28C28` `#3FD0F0` |
| Spider-Man 2 boss / card | `#1E1E3A` `#2EE6E6` `#FF3D7F` `#E0303A` |
| Destiny 2 subclass | `#34435A` `#79C8FF` `#0B0B0B` |
| Cyberpunk driving | `#111005` `#FF5D52` `#5EF6FF` `#F3E600` |
| HUD Clock | `#0B101A` `#F2A33A` `#8C8CF0` `#38A8F0` |
| Western HUD concept | `#2C8BBE` `#F0DCAE` `#1E2230` `#6BD36B` |
| Sci-fi reticle / rings / topography FUI | `#142F3D` `#4FB8E8` `#F5A623` `#FF7A2E` |

### Mobile App UI References
| Reference | Main colours |
|---|---|
| SQUIRE barber widget | `#131313` `#0083FF` `#FFFFFF` |
| WanderWise flow | `#FFFFFF` `#F4F2F1` `#FF7A2F` `#5B4BC4` |
| Glide fun banking | `#2A265E` `#FDD8B8` `#FFE600` `#81D3D0` |
| AI fitness intro | `#16C22B` `#FFFFFF` `#E1EDEF` `#38261D` |
| CashPilot | `#111111` `#BBC9B0` `#B8A8F0` |
| Zest health | `#2E3033` `#F5C518` `#F0506E` |
| Merci tips | `#FFFFFF` `#F7F8FC` `#2F6BFF` |
| Strum paywall | `#060605` `#285233` `#A3F05A` |
| Resume Builder | `#587AAB` `#99BCE7` `#E8EFFE` `#22C55E` |
| AppLayouts Pro | `#F2F2F7` `#4F46E5` `#007AFF` |
| Video PRO paywalls | `#050E18` `#112A46` `#2F7BFF` `#F5B000` |
| Wealth settings | `#211F1D` `#13110F` `#B8925A` |
| FitPulse settings | `#E1E6E4` `#FFFFFF` `#7C3AED` `#111827` |
| Social analytics | `#FFFFFF` `#F6EDE9` `#F97316` |
| Event Hub profile | `#FFFFFF` `#9BA6E8` `#5B6CF0` |
| Vivid profile | `#0F0F0E` `#9497D6` `#FAEF7B` |
| TravelMate | `#D1F079` `#FFFDF8` `#A9A5D6` `#46443C` |

### Web and SaaS UI References
| Reference | Main colours |
|---|---|
| Enclose | `#FFFFFF` `#171717` `#33333A` `#A4B1C4` |
| Ardia | `#F1ECE3` `#8C985C` `#111111` `#F5C542` |
| exe.dev | `#2C2A28` `#46707D` `#7E7F7A` `#F5F1E8` |
| telli | `#FCFAF5` `#EDEDED` `#1D4ED8` `#F2A65A` |
| Symmetry | `#F7F6F5` `#6CB4DE` `#3FA34D` `#F0B93A` |
| Audienceful | `#FDFDFD` `#F2F1EF` `#2563EB` `#08090A` |
| Fontsight | `#070709` `#2F3BFF` `#FFE14D` `#EBEBE2` |
| Optivize AI concept | `#EDFBE8` `#AFF48F` `#2F4A2A` |
| "redacted" analytics concept | `#DBE3E8` `#68741D` `#B8F25C` `#111111` |
| Zentra concept | `#FAF9F5` `#F0EDDC` `#FDE047` `#1C1C1A` |
| Inntegrate dashboard | `#101216` `#F7F8F8` `#8B5CF6` `#10B981` |
| User management table | `#FFFFFF` `#FAFBFC` `#22C55E` `#EF4444` |
| Finexy dashboard | `#E7E9ED` `#F6F7F5` `#C6F432` `#1F5E2E` |
| Synora dashboard | `#F1F1F1` `#9B7BEA` `#EE9E73` `#76EB86` |

### UI Inspiration Galleries (share images)
| Reference | Main colours |
|---|---|
| Mobbin | `#FFFFFF` `#F5F5F4` `#111111` |
| Refero | `#FFFFFF` `#252534` `#E8452C` |
| ScreensDesign | `#F5F4FE` `#0F161A` `#5B4CF5` |
| SaaS Landing Page | `#27272A` `#F7F8F9` `#131622` |
| Recent | `#FFFFFF` `#000000` `#1F4FD8` |
| Awwwards | `#F0F1F5` `#C9A44C` `#C0141C` `#1FB5A8` |
| Game UI Database | `#120023` `#5E2873` `#E04BD8` |
| Interface In Game | `#030303` `#121212` `#FFFFFF` |

### New reference notes (2026-12-01)
| Reference | Main colours |
|---|---|
| btop / gotop Solarized / k9s | `#080808` `#E03C3C` `#4CD34C` / `#002B36` `#2AA198` / `#000000` `#5FD7FF` |
| Charm (Glow, Huh, Lip Gloss, Crush) | `#161616` `#F25D94` `#7571F9` `#714CBF` |
| Posting / Helix default theme | `#11131D` `#3C354F` `#3AD6C5` / `#3B224C` `#281733` |
| Open WebUI / Chatbot UI | `#000000` `#3C3C3C` / `#181818` `#0A0A0A` |
| LobeHub / DocsGPT | `#624369` `#DAD6F3` / `#F9F8FB` `#7D54D1` |
| uBlock Origin / Dark Reader / AdGuard | `#FFFFFF` `#1A73E8` / `#222326` `#2E3137` / `#202020` `#67B279` |
| Heroic / r2modman / GDLauncher | `#212123` `#30C5F2` `#0BD58F` / `#1F2D3B` `#32B7F0` / `#1C1E25` `#2B6CB0` |
| RetroDECK / OpenGamepadUI / RetroArch XMB | `#151515` `#FF4FD8` / `#36394D` `#59BABB` / `#284A69` `#3A677F` |

### No-image brand references
| Reference | Main colours |
|---|---|
| Windows 11 Fluent (dark / light) | `#202020` `#2B2B2B` `#60CDFF` / `#F3F3F3` `#0067C0` |
| NVIDIA App | `#121212` `#1E1E1E` `#76B900` |
| Razer Synapse | `#111111` `#1F1F1F` `#44D62C` |
| Steam | `#171A21` `#1B2838` `#66C0F4` |
| Discord (classic dark) | `#1E1F22` `#313338` `#5865F2` |
| Linear | `#08090A` `#0F1011` `#5E6AD2` |
| Raycast | `#1C1C1E` `#2C2C2E` `#FF6363` |
| 1Password / Bitwarden | `#1A1D23` `#0572EC` / `#175DDC` |
| Stripe | `#FFFFFF` `#0A2540` `#635BFF` |
| Per-game profile blueprint (example brand) | `#121318` `#1B1D24` `#00E5FF` `#B26BFF` |
| Site health dashboard blueprint | `#0F1115` `#171A21` `#3B82F6` `#EF4444` |

## Image status (2026-12-01)
- The four notes added on 2026-12-01 had their 159 images saved locally into `Attachments/UI References` that day (GitHub READMEs, Firefox Add-ons previews, project CDNs). Every image also has a full written spec, so the notes still work in the shared copy, where screenshots are left out.

## Status changes found (2026-11-27)
- Screenlane now redirects to Page Flows.
- UI Sources now redirects to ScreensDesign.
- Godly now redirects to Recent (recent.design).
- UI Garage is closing down.

## Pitfalls
- **Copying a reference 1:1.** Combine 2–3 references and your own palette; never ship traced art or brand colours of another product.
- **Trusting "est." hex values as exact.** Re-sample from the image if exact colour matters.
- **Using concept shots as proof.** Dribbble/Behance concepts were often never shipped; check a real app in [[UI Inspiration Galleries]].
- **Adding images without specs.** New references must get a `Spec` callout (format in [[UI Inspiration Galleries]]).

## Sources
- See the Sources section of each linked note. Image specs written 2026-11-27 to 2026-11-28 from the saved images; palettes measured with a median-cut colour count plus visual estimates.

## Related
- [[UI Design MOC]] · [[UI Patterns That Keep Users]] · [[Visual Design Fundamentals]] · [[Design Systems and Tokens]]
- [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Implementation in Engines]]
- [[Modern Windows Look and Fluent Design]] · [[Roblox Development MOC]] · [[App Building Hub]]
