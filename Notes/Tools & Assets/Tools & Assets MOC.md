---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, moc]
source: claude-chat
cssclasses: [sec-tools]
type: moc
summary: "Map of the Tools & Assets section: icons, fonts, colours, design tools, game assets, sound, 3D/Blender, AI generators, Roblox and app dev tooling, store art, asset pipelines, pixel art and 2D sprites, character animation and mocap, version control for big binary assets, diagram tools, photogrammetry and 3D scanning, terrain and procedural world tools, character creators and avatars, GPU texture compression and the licence rules for shipping all of it in paid apps and games."
use-when: ["starting any app, website or game and needing assets or tools", "checking whether an asset can ship in a paid product", "finding the right tool note quickly", "planning the asset pipeline for a new project"]
stack: [wpf, winui, electron, web, roblox, godot, unity, blender, figma]
level: beginner
verified: 2026-11-28
---

# Tools & Assets MOC

Map of content for the tools, assets and resources directory (late 2026). Every note follows the [[Note Standard - AI Reference Format]]: TL;DR, use-when, tables with price/licence/link, pitfalls, unverified list and dated sources.

> [!summary] TL;DR
> - **Before you ship anything third-party, read** [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].
> - **CC0 / MIT / OFL first.** Anything marked **NC** or "personal use" is out if you earn money.
> - **AI output rights depend on the plan tier** on the day you generated it.
> - **Treat Toolbox models, plugins and MCP clients as untrusted** until reviewed.
> - Keep a per-project `CREDITS.md`: Asset | Author | Licence | URL | Where used | Date.
> - Worked examples rotate through sample projects (Windows tray tools such as a focus timer or screenshot tool, a habit-tracker app, a recipe SaaS, Roblox and indie games); swap in your own app.

## Start here (reading order)
1. [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] — the rules that apply to everything below.
2. [[Icon Libraries]] and [[Fonts & Typography]] — the first two asset decisions in any UI.
3. [[Colour & Palette Tools]] — palette, scales, contrast checks.
4. [[Design & Prototyping Tools]] — where you mock it up.
5. [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] — how assets get into your build.
6. Then the stack-specific notes for what you're building (paths below).

## All notes

| Note | One-line summary |
|---|---|
| [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] | Licence-by-licence and asset-by-asset answers to "can I ship this in a paid app or game?", where credits go, launch checklist. Also: paid/subscription licence table (Font Awesome Pro, Envato Core/Plus/Ultimate, Freepik, Epidemic, ElevenLabs), `CREDITS.md` template, worked licence audit of a Roblox simulator. 2026-12 additions: launch-ready checklist, auto-generated code-dependency notices per stack, Roblox asset-ID audit script, what to do when a claim arrives (DMCA/DSA/UK), Megascans and Unity AI-training rules, worked Electron licence audit |
| [[Icon Libraries]] | Lucide, Phosphor, Fluent System Icons, Segoe Fluent Icons, Material Symbols, Heroicons, Tabler, Iconify, game-icons.net, Kenney: licences, counts and getting them into each stack. Also: notice-file text, chunky Roblox icon restyle recipe, worked example of a 24-icon simulator HUD set. 2026-12: Font Awesome 7 status, icon-semantics table, required icon sizes per surface (Windows, web, extensions, iOS, Android, Roblox, Discord), accessible icon-button code, SVG sprite builder, worked Chrome extension |
| [[Fonts & Typography]] | Inter, Geist, JetBrains Mono, Segoe UI Variable, chunky game fonts, licence types (OFL, Adobe Fonts, personal-use), embedding code, Roblox fonts and the Gotham removal. Also: subsetting with `pyftsubset`, paid font licence types, worked example of fonts for a focus-timer tray app, site and store art. 2026-12: type-scale tokens, CLS-free fallback fonts, Unity TMP and Godot fallback code, language-coverage table, worked Discord bot welcome-card rendering |
| [[Colour & Palette Tools]] | Coolors, Realtime Colors, Huemint, Radix/Tailwind/OKLCH scales, WebAIM/APCA/Colour Contrast Analyser, WCAG numbers, palette → WPF/WinUI/CSS/Luau tokens. Also: contrast formula in C#, colour-blind-safe palettes and rarity ramp, palette licensing, worked screenshot-tool token set. 2026-12: tokens.json → CSS/XAML/Luau generator, contrast unit test, OKLCH scale code, dark-mode rules, game palette approaches, worked Discord bot embed + dashboard colours |
| [[Design & Prototyping Tools]] | Figma seats, prices and AI credits, Figma plugins and MCP, Penpot, Framer, Rive, Lottie, Spline, Photopea, Canva, Affinity, Krita, GIMP, Inkscape, design handoff per stack. Also: export settings per target, Community-file licences, worked Roblox shop mock-up to Studio. 2026-12: Affinity free-with-Canva-account confirmed, design-file checklist and structure, AI design tools, Figma Variables → CSS script, Rive web code, worked Penpot bot dashboard |
| [[Free Game Assets & Licences]] | Kenney, Quaternius, KayKit, Poly Haven, ambientCG, Mixamo, Fab, Unity Asset Store, Sketchfab, itch.io, OpenGameArt, Creator Store; using marketplace assets in other engines. Also: Creator Store selling rules (USD 2.99/4.99 floors, escrow), Toolbox audit script, worked CC0 tycoon map. 2026-12: Megascans free again (2026-11) with AI training allowed, art-direction unification recipe, gltf-transform batch optimisation, Mixamo → engine paths, AI-training clause table, worked three.js product scene |
| [[Sound Effects and Music Sources and Licences]] | SFX and music sources (Kenney, Sonniss GDC, freesound, Pixabay, Epidemic Sound, Kevin MacLeod, AI audio), Content ID traps, Roblox audio limits, formats and loudness. Also: 2026 price conflicts, composer contract checklist, ffmpeg normalise script, worked UI-sound and Roblox SFX examples. 2026-12: Suno/Udio post-settlement terms, audio spec sheet, Howler/Unity mixer/Roblox SoundGroup code, licence-proof folder, AI audio decision table, worked Expo habit-app sounds |
| [[3D Modelling & Blender for Roblox]] | Blender 5.2 LTS/5.3, Blockbench, MagicaVoxel, texturing tools, add-ons, Roblox FBX export and budgets, exports for Godot/Unity/web, batch-export script. Also: re-checked texture facts (1024 cap, OpenGL normals), AI-mesh clean-up pipeline, source-model licences, worked five-pet stud set. 2026-12: model acceptance checklist, headless Blender CI validator, Godot `-colonly` kit exporter, texel density table, UGC pointers, worked Godot modular dungeon kit |
| [[AI Tools for Devs & Artists]] | Roblox Assistant/Cube/Studio MCP, Copilot (usage-based since 2026-06-01), Cursor, Claude Code, image/3D/audio generators and their per-tier commercial terms. Also: one-table tier → commercial-rights map, provenance record template, worked AI key art for a clipboard-history tool's store hero. 2026-12: Suno/Udio/Meshy updates, AI-assisted work checklist, asset-training permissions table, AI-adjacent tools (upscalers, background removal, MCP), Blender budget check, worked Godot roguelite AI policy |
| [[Roblox Dev Tooling]] | Rokit, Rojo, Wally/pesde, luau-lsp, Selene, StyLua, Lune, Darklua, Asphalt/Tarmac, common packages, config files and a CI workflow. Also: Open Cloud key set-up, `asphalt.toml`, upload limits, tool vs package licences, worked icon-sheet and SFX upload. 2026-12: Asphalt keys/lockfile/`--dry-run` confirmed, partial Rojo project, luau-lsp CI, Open Cloud Luau Execution tests with a Lune script, gated publish, Creator Store USD selling, worked team CI adoption |
| [[App Dev Tools & Store Assets]] | Visual Studio/Rider/VS Code, WPF/WinUI inspectors, Electron and mobile tooling, API clients, store fees, store art size table. Also: ImageMagick store-asset export script, listing text limits, worked Microsoft Store listing for an audio-switcher tray tool. 2026-12: submission checklist, Expo and Flutter icon config, other stores (Chrome, AMO, itch, Epic, Discord directory), 2026-12 version picks (.NET 10, Unity 6.3 LTS, Godot 4.6), worked App Store + Play listing; VS Code link fixed |
| [[Mockup, Screenshot and Trailer Tools]] | ShareX, Snipping Tool, ScreenToGif, Shots.so, CleanShot X, AppLaunchpad, Rotato, OBS, DaVinci Resolve, ffmpeg GIF recipe, capture checklist, trailer recipe. Also: Microsoft Store media and encoding specs (re-checked), Store-ready ffmpeg export, rules for showing other games, worked screenshots + trailer. 2026-12: Steam trailer specs (re-checked), acceptance checklist, cross-store size table, Playwright/fastlane automation, OBS settings, trailer structure, WebVTT and ffmpeg cutdowns, worked Steam roguelite media |
| [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] | Format matrix, repo layout, per-stack import settings and code, export script, size budgets. Also: MSIX visual-asset size table, tray icon rules, sprite-sheet packers, worked icon + font pipeline for a focus-timer app. 2026-12: pipeline checklist, naming conventions, sharp image pipeline, Godot import-preset script, Unity AssetPostprocessor, Roblox sprite-sheet module, electron-builder config, if-X-then-Y table, worked Godot platformer |
| [[Learning Hubs & Communities]] | Official docs, Roblox/.NET/web/gamedev communities, YouTube, newsletters, how to ask for help, safe hiring. Also: where to learn asset skills, commissioning terms (UK/US copyright assignment), worked 30-icon commission. 2026-12: source trust ladder, Discord bot and mobile communities, platform change feeds, question template, learning with AI, 30-day plans, worked Discord bot learning path |
| [[Photo and Illustration Libraries]] | Unsplash, Pexels, Pixabay, unDraw, Storyset, Open Peeps, Humaaans, Blush: 2026 licence terms, where each can go (app, store page, icon, merch), credit templates, stack import. Also: paid libraries (Envato, Freepik, Adobe Stock), optimisation commands, worked website illustrations. 2026-12: image-type picker, theme-aware SVG illustrations, mobile formats, stock vs AI vs commission table, worked Discord bot website images |
| [[Paid Icon and UI Kits]] | Untitled UI, Streamline, Central Icons, Tailwind Plus, shadcnblocks, Flowbite Pro: prices, seats, what the licences allow, public-repo and resale bans. Also: Font Awesome Pro and Flaticon/Freepik tiers, worked recipe-SaaS website on shadcnblocks. 2026-12: kit evaluation rubric, licence questions, private-file patterns (`.npmrc`, submodules, free fallback icons), game UI kits (Unity/itch/Fab/Roblox), worked Unity mobile GUI kit purchase |
| [[Localisation and Translation Tools]] | Crowdin, Weblate, Lokalise, Tolgee, POEditor, DeepL/Google/Azure/LLM translation, MT + review workflow, file formats per stack, free open-source plans, Roblox localisation. Also: localised store assets, DeepL `.resx` script, worked German/Brazilian Portuguese release. 2026-12: i18next ICU setup, CI locale checker, LLM translation with guardrails, Godot/Roblox/Unity snippets, worked Discord slash-command localisation |
| [[Texture and VFX Tools]] | EmberGen, Blender sims, sprite-sheet packers, Material Maker/ArmorPaint/InstaMAT, Roblox ParticleEmitter flipbook rules, Godot/Unity flipbook settings, VFX pack licences. Also: Blender flipbook render script, worked egg-hatch effect. 2026-12: VFX quality checklist, particle budgets, ORM/channel packing, Godot erosion shader, Roblox emitter code, Unity VFX pool, worked Godot dungeon floor material |
| [[Voice-Over and TTS Licensing]] | ElevenLabs, Azure/Google/Polly TTS, Kokoro/Piper and other open models, voice actor contracts, cloning consent law, store AI disclosure, TTS code per stack. Also: worked onboarding narration and Roblox NPC barks. 2026-12: line database pipeline, ElevenLabs batch and Kokoro scripts, TTS proxy with caching, lip-sync tools, worked Discord voice-channel announcer |
| [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]] | **New 2026-12-01.** Aseprite (US$19.99, source-available EULA), Pixelorama (MIT), LibreSprite (GPL-2.0), Piskel, Krita; Spine editions, $500k Enterprise rule and runtime licence; DragonBones legacy; Aseprite CLI batch export; import code for Godot (`SpriteFrames` builder), Unity (Aseprite Importer + PPU postprocessor), Phaser, CSS and Roblox (`ImageRectOffset` animator); pixel-perfect settings; worked Godot roguelite and Discord bot mascot |
| [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] | **New 2026-12-01.** Mixamo terms (royalty-free, no raw-file redistribution), Cascadeur Free/Indie/Pro (US$100k cap), Rokoko Vision and Move One prices, suit mocap, Roblox Animation Editor/Capture; retarget and clean-up pipeline, in-place vs root motion, Blender batch script, Unity Humanoid postprocessor, Roblox and Godot playback code, clip lists per genre, budgets; worked Roblox battlegrounds and Unity mobile brawler |
| [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]] | **New 2026-12-01.** GitHub LFS quotas (10 GiB, 2/4/5 GB file caps), Perforce P4 free 5 users, Unity Version Control's 2026 no-seat-charge cloud pricing, Diversion, Anchorpoint, Epic's MIT Lore; `.gitattributes` with `lockable`, Unity Smart Merge, large-file guard script, CI LFS caching, P4 typemap, migration recipes, cost table; worked Godot team and Roblox studio |
| [[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]] | **New 2026-12-01.** Mermaid 12 (renders on GitHub/Obsidian), D2, PlantUML, Structurizr/LikeC4, Excalidraw (+ Excalidraw+ US$6), draw.io, tldraw SDK licence trap, xyflow; copy-paste Mermaid for bots/extensions/Roblox/ER, D2 example, CI rendering, embedded Excalidraw in Next.js, style guide, AI prompting; worked Discord bot docs and Roblox systems map |
| [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] | **New 2026-12-01.** RealityScan 2.x (free under US$1M revenue), Meshroom/COLMAP, Metashape, phone apps (Polycam/KIRI/Scaniverse plans in flux), Gaussian splat tools (Postshot, Brush, SuperSplat); capture rules, scan → low-poly PBR pipeline with a headless Blender bake script, gltf-transform/KTX2, budgets per target, freedom-of-panorama and release rules (UK/US/EU); worked Godot rock kit and a `<model-viewer>` product viewer |
| [[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]] | **New 2026-12-01.** Gaea tiers (free/US$99/US$199/US$299, Indie < US$100k), World Machine, Houdini Indie (US$100k cap), Blender Geometry Nodes, engine terrain (Unity, Unreal PCG, Godot Terrain3D, Roblox import); real DEMs (USGS, Copernicus, UK LiDAR OGL); 16-bit and 2^n+1 rules, masks, Python RAW converter, Unity height + splat importer; worked Unity survival island and Roblox real-hill race map |
| [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] | **New 2026-12-01.** VRoid/VRM (licence fields inside the file), MetaHuman in any engine since 2025-06, Character Creator 5 software vs content licences, MPFB 2 (CC0 assets), Daz Interactive Licences, Blockbench, Ready Player Me shutdown (2026-01-31); budgets per target; three-vrm loader that enforces VRM licences; Unity modular outfit equipper for a mobile RPG |
| [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] | **New 2026-12-01.** BCn/ASTC/ETC2/Basis formats, memory maths, format per map type and platform, sRGB vs linear, `ktx create` (replaces `toktx`), basisu, astcenc, texconv, Compressonator; Unity `AssetPostprocessor`, Godot VRAM compression, Unreal settings, Roblox and WebGL/WebGPU; Node KTX2 build script with budgets; worked Godot PC + Android game |

Every note above (except this MOC) has a Worked example, an FAQ and a Real-world references section (added 2026-11-28), and since 2026-12-01 also a **What great looks like** acceptance checklist, a **second worked example** in a different project type (Discord bot, mobile app, browser extension, Godot/Unity game, web) and a **Common AI mistakes** table.

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| **Windows tray utility (clipboard history, focus timer, audio switcher)** | [[Icon Libraries]] (Fluent) → [[Fonts & Typography]] (Segoe UI Variable) → [[Colour & Palette Tools]] (dark theme, High Contrast) → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] (WPF/WinUI, `.ico`) → [[App Dev Tools & Store Assets]] → [[Mockup, Screenshot and Trailer Tools]] |
| **Browser extension + companion site (tab manager, reading list)** | [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] → [[Icon Libraries]] (Phosphor/Lucide across surfaces) → [[Fonts & Typography]] (Inter + JetBrains Mono) → [[Colour & Palette Tools]] → [[Design & Prototyping Tools]] → [[App Dev Tools & Store Assets]] |
| **Roblox simulator / trend game** | [[Roblox Dev Tooling]] → [[Fonts & Typography]] (Roblox fonts) → [[Icon Libraries]] (game-icons.net/Kenney) → [[Free Game Assets & Licences]] → [[3D Modelling & Blender for Roblox]] → [[Texture and VFX Tools]] (flipbooks) → [[Sound Effects and Music Sources and Licences]] → [[AI Tools for Devs & Artists]] (Assistant, Cube, MCP) |
| **Godot or Unity indie game** | [[Free Game Assets & Licences]] → [[3D Modelling & Blender for Roblox]] (Godot/Unity export section) → [[Sound Effects and Music Sources and Licences]] → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] → [[Mockup, Screenshot and Trailer Tools]] (Steam capsule + trailer) |
| **Website / SaaS landing page** | [[Design & Prototyping Tools]] → [[Fonts & Typography]] (Geist/Inter, self-host) → [[Colour & Palette Tools]] (Tailwind/OKLCH) → [[Icon Libraries]] (Lucide) → [[Mockup, Screenshot and Trailer Tools]] |
| **Electron productivity app** | [[Icon Libraries]] → [[Fonts & Typography]] → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] → [[App Dev Tools & Store Assets]] |
| **Mobile app** | [[Design & Prototyping Tools]] → [[Icon Libraries]] (Material Symbols / SF-style) → [[App Dev Tools & Store Assets]] (Expo/EAS, store sizes) → [[Mockup, Screenshot and Trailer Tools]] |
| **Discord bot (embeds, dashboard, welcome cards, voice)** | [[Colour & Palette Tools]] (embed + dashboard colours) → [[Fonts & Typography]] (welcome cards) → [[Photo and Illustration Libraries]] (site and embed images) → [[Localisation and Translation Tools]] (slash-command localisation) → [[Voice-Over and TTS Licensing]] (voice channels) → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] |
| **Anything with AI-generated art or audio** | [[AI Tools for Devs & Artists]] → [[Voice-Over and TTS Licensing]] → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |
| **App going multilingual** | [[Localisation for Desktop Apps]] → [[Localisation and Translation Tools]] → [[Fonts & Typography]] (glyph coverage) → [[App Store Optimisation]] |
| **2D / pixel-art game (Godot, Unity, Phaser)** | [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]] → [[Colour & Palette Tools]] (palette) → [[Free Game Assets & Licences]] (placeholders) → [[Texture and VFX Tools]] (flipbook effects) → [[Sound Effects and Music Sources and Licences]] → [[Mockup, Screenshot and Trailer Tools]] |
| **3D characters that need animation (Roblox, Godot, Unity)** | [[3D Modelling & Blender for Roblox]] → [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] → [[Free Game Assets & Licences]] (animated packs) → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |
| **Team project with big art/audio files** | [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]] → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] → [[Roblox Dev Tooling]] (Rojo teams) |
| **Realistic props, products or places from real objects** | [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] → [[3D Modelling & Blender for Roblox]] (clean-up, export) → [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |
| **Open world, island or landscape (Unity, Unreal, Godot, Roblox)** | [[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]] → [[Texture and VFX Tools]] (terrain materials) → [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] (scanned props) → [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] |
| **Characters and avatars (game, VTuber app, social app)** | [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] → [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] → [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |
| **Web 3D site or game that must load fast** | [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] → [[Free Game Assets & Licences]] (gltf-transform) |
| **Documenting any app, bot, extension or game** | [[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]] → [[Design & Prototyping Tools]] (UI flows) → [[Learning Hubs & Communities]] (where to share docs) |

## Quick rules across the folder
1. **The licence belongs to the asset, not the site.** Check every item on OpenGameArt, itch.io, Sketchfab, freesound, Fab and Iconify.
2. **CC0 first** for commercial Roblox games (Kenney, Quaternius, Poly Haven). Anything marked **NC is out** if you monetise.
3. **AI output rights depend on the plan tier** you were on when you generated it.
4. **Treat Toolbox models and MCP clients as untrusted** until you've reviewed them.
5. Keep a per-project credits file: Asset | Author | Licence | URL.
6. **Don't bundle system fonts or icon fonts** (Segoe) in cross-platform apps.
7. **Royalty-free ≠ Content-ID-free** for trailer music.

## Reference Library pointers

The [[Reference Library MOC]] holds directories this section leans on:

| Reference note | Use it with |
|---|---|
| [[Official Documentation Directory]] | Roblox Creator Docs, Microsoft Learn, Steamworks, Godot/Unity docs behind every pipeline note |
| [[Platform Policies and Guidelines Directory]] | Store media rules, AI disclosure, Roblox content and IP policies |
| [[Reference Repos - Roblox and Luau]] | Real Rojo/Asphalt projects and asset folders |
| [[Reference Repos - Windows Desktop Apps]] | WPF/WinUI apps with icon, font and MSIX asset sets |
| [[Reference Repos - Godot, Unity and Indie Games]] | Engine import settings and credited CC0 assets |
| [[Reference Repos - Websites and Web Apps]] | Web projects using Lucide/shadcn/Tailwind |
| [[Talks, Courses and Channels Worth Your Time]] · [[Blogs, Newsletters and Communities]] | Learning asset skills |
| [[Standards, RFCs and Specs Every App Developer Meets]] | WCAG, BCP 47, SPDX licence IDs |
| [[UI Inspiration Galleries]] | Visual references before choosing kits and icons |
| [[Algorithms for Images, Audio and Media]] | Resizing, dithering, perceptual hashing, loudness and waveform maths behind asset pipelines |
| [[Reference Repos - Multiplayer and Game Networking]] | Netcode repos when animation and assets must work online |

## Remaining gaps (to fill later)
- **EmberGen, InstaMAT** terms could not be re-checked on 2026-12-01 (search quota ran out mid-pass).
- **Google Play and Apple screenshot sizes** in [[App Dev Tools & Store Assets]] are still unverified (Steam and Microsoft Store sizes were confirmed 2026-11-28).
- **Prices that couldn't be confirmed from official pages on 2026-11-28:** Tailwind Plus (and whether it's still sold after Tailwind joined Shopify), Flowbite Pro, EmberGen, InstaMAT, Crowdin, DeepL API Pro, Azure and Google TTS.
- **Roblox VFX plugins** (community emitter editors and previewers) are not reviewed; [[Texture and VFX Tools]] covers only built-in tooling.
- **Re-checked only via third-party search on 2026-11-28 (official pages not fetched):** Font Awesome Pro tiers, Envato Elements Core/Plus/Ultimate prices, Freepik/Magnific rebrand, Epidemic Sound plan names, ElevenLabs Starter/Creator.
- **Checked only via search summaries on 2026-12-01:** Polycam/KIRI/Scaniverse plans (reports conflict), Character Creator 5 price and content tiers, MetaHuman seat price above US$1M, World Machine and World Creator prices, `ktx create` flag names in KTX-Software 4.4.
- **Roblox texture spec page** still contradicts itself (1024 vs 4096); all notes plan for 1024.

## Key takeaways
- This folder is a starting directory. Prices and terms were checked in November 2026 and change often, so re-check before paying or shipping.
- Each note's `## Unverified / changes fast` section lists what to re-check first.

## Related
- [[App Building Hub]] · [[Home]] · [[Note Standard - AI Reference Format]]
- [[UI Design MOC]] · [[UI References MOC]] · [[Roblox Development MOC]] · [[Game Engines & Gamedev MOC]]
- [[Desktop App Engineering MOC]] · [[Selling Apps MOC]] · [[AI-Powered Apps MOC]]
