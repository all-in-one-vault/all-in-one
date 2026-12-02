---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, game-assets]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Where to get free and cheap 3D models, textures, HDRIs, animations, 2D sprites, UI kits and sounds (Kenney, Quaternius, Poly Haven, ambientCG, Mixamo, Fab, Unity Asset Store, Sketchfab, itch.io, OpenGameArt, Creator Store), each source's licence, and how to bring them into Roblox, Godot, Unity and the web."
use-when: ["finding free models, textures or animations for a game", "checking if a marketplace asset can be used in Roblox or Godot", "prototyping a game with placeholder art", "auditing a Roblox Toolbox model before publishing", "building a credits list"]
stack: [roblox, godot, unity, unreal, blender, web, threejs]
level: beginner
verified: 2026-11-28
---

# Free Game Assets & Licences

Where to get free 3D models, textures, animations and sounds, and what each licence lets you do in a Roblox game, indie game or app.

> [!summary] TL;DR
> - **CC0 first:** Kenney, Quaternius, KayKit, Poly Haven, ambientCG. Commercial use, no credit, low risk.
> - **Big marketplaces (Fab, Unity Asset Store) are royalty-free but no redistribution.** Fab Standard and Unity standard EULA assets can be used in *other* engines (including Godot and Roblox) when embedded in your game; Unity-published "Companion" packages and Fab "Reference only"/legacy items are exceptions.
> - **Per-asset licences** on OpenGameArt, itch.io, Sketchfab, freesound, Poly Pizza: read every item, drop anything **NC**.
> - **Mixamo** is free for commercial games, but you can't redistribute the raw FBX files.
> - **Roblox Toolbox models are untrusted code** until you've read every script.
> - Keep `CREDITS.md` from day one. Full licence table: [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Use this note when
- You need art fast for a prototype, game jam or MVP.
- You found an asset and want to know if it can ship in a game that sells game passes, a Steam game, or an app.
- You need to move an asset from one ecosystem (Fab, Unity store) to another (Roblox, Godot).
- Wrong note? For sounds and music see [[Sound Effects and Music Sources and Licences]]. For icons see [[Icon Libraries]]. For making your own models see [[3D Modelling & Blender for Roblox]]. For AI-generated assets see [[AI Tools for Devs & Artists]].

## Directory — CC0 and near-CC0 sources (use first)

| Name | What it's for | Free/Paid | Licence | Formats | Link |
|---|---|---|---|---|---|
| **Kenney** | Huge library (40,000+ assets, **unverified** count) of 2D/3D packs, UI kits, icons, fonts and audio in a clean, consistent style | Free (optional donation or paid All-in-1 bundle) | **CC0**: commercial use OK, no attribution needed. Don't use the Kenney logo on its own | PNG, SVG, FBX, OBJ, GLB, OGG | https://kenney.nl/support |
| **Quaternius** | Low-poly 3D packs (characters, props, nature, sci-fi, RPG, animals), many rigged and animated | Free standard packs. Paid "Source" versions with extra models | **CC0** (stated on each pack page) | FBX, OBJ, glTF, Blend | https://quaternius.com/packs/fantasypropsmegakit.html |
| **KayKit (Kay Lousberg)** | Stylised low-poly kits (dungeon, adventurers, city builder, space base) with a shared texture atlas | Free + paid extended packs on itch.io | **CC0** (**unverified** per pack — check each page) | FBX, GLTF, OBJ | https://kaylousberg.itch.io |
| **Poly Haven** | HDRIs (16k+), photoscanned PBR textures (8k+), realistic models | Free (Patreon-supported) | **CC0**: any use, including commercial and AI training. You can't claim authorship or re-license the assets | HDR/EXR, PNG/JPG/EXR maps, glTF, Blend, FBX | https://polyhaven.com/license |
| **ambientCG** | 2,000+ PBR materials, HDRIs, decals (**unverified** count) | Free | **CC0** | PNG/JPG maps at 1K–8K, `.blend`, MaterialX | https://ambientcg.com |
| **Poly Pizza** | Search engine for low-poly models (many from Google Poly archive, Quaternius, Kenney) | Free | Mix of **CC0 and CC BY** — check each | GLB, FBX, OBJ | https://poly.pizza |
| **Kenney/Quaternius-style UI kits on itch.io** | Buttons, panels, frames | Free/paid | Per pack | PNG, 9-slice | https://itch.io/game-assets/free |

## Directory — per-asset or marketplace licences

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| **Mixamo (Adobe)** | Auto-rigging plus a big library of humanoid mocap animations | Free with an Adobe ID (no Creative Cloud needed) | Royalty-free for personal and commercial projects. **You can't redistribute the raw character or animation files** as assets. Bipedal humanoids only | https://helpx.adobe.com/au/creative-cloud/faq/mixamo-faq.html |
| **Fab (Epic Games)** | Unified marketplace (replaced Unreal Marketplace, Sketchfab store, ArtStation marketplace and Quixel). Free giveaways every two weeks plus permanently free items | Free and paid | **Fab Standard Licence** (free or paid — same terms): use in any engine or tool, including Unity, Godot, UEFN and Roblox, as part of a product; no reselling or giving away the raw files. Also **CC BY** free items. Exceptions: "Reference only", "Quixel Legacy" and old UE-only items | https://dev.epicgames.com/documentation/fab/licenses-and-pricing-in-fab |
| **Megascans (on Fab)** | Photoscanned surfaces, 3D assets, vegetation | **Free again** — the full library returned to Fab's free shelf with listing updates finishing 2026-11-12 (most of it had been paid from 2025-01); needs an Epic account. Purchases made on/after 2025-01-01 refunded as Epic balance by end of 2026 | Fab Standard Licence (any engine, commercial products, no standalone redistribution); updated terms **permit AI training** on Megascans and Megaplants. Quixel Bridge only serves legacy assets; Mixer development has ended | https://www.fab.com |
| **Unity Asset Store** | 13,000+ highly rated assets: models, VFX, tools, templates | Free and paid; frequent sales | Standard Unity Asset Store EULA: commercial use when embedded in your game, per-seat licensing for tools; Unity support says **other engines are OK** under the EULA. **Unity Companion Licence** packages (Unity-published) are Unity-only | https://support.unity.com/hc/en-us/articles/34387186019988-Can-I-use-assets-from-the-Asset-Store-with-other-engines |
| **OpenGameArt** | Community art, music and SFX of every style | Free | **Set per asset**: CC0, CC-BY, CC-BY-SA, GPL and others. If several licences are listed, you choose one | https://opengameart.org/content/faq |
| **itch.io assets** | Indie packs (pixel art, UI kits, SFX, music, fonts), both free and paid | Free and paid | **Set per asset by the creator.** Check the "More information" section or the description. Many say "use anywhere, don't resell unaltered". Filter by licence in the URL (e.g. `/free`, `code-unlicense`) | https://itch.io/game-assets/newest/code-unlicense/free |
| **Sketchfab** | Very large 3D model library. Filter by "Downloadable" and by licence | Free (CC) and paid (Standard licence; paid store moving to Fab) | Mostly **CC BY** variants, some CC0. Avoid CC BY-NC for commercial games. Paid models use Sketchfab's Standard License | https://sketchfab.com/blogs/community/refine-downloadable-model-searches-with-new-license-filters |
| **CraftPix, GameDev Market, Itch bundles** | 2D sprites, tilesets, GUI | Free samples + paid | Custom royalty-free licences — no resale, usually no AI training | https://craftpix.net/file-licenses/ |
| **freesound.org** | Community sound effects and field recordings | Free (account needed) | **Set per sound**: CC0, CC BY 4.0 or CC BY-NC 4.0 (older uploads may use Sampling+) | https://www.freesound.org/help/faq |
| **Godot Asset Library** | Addons, shaders, demos (mostly code, some art) | Free | Each asset states its licence (mostly MIT) | https://godotengine.org/asset-library/asset |
| **Roblox Creator Store** | Models, meshes, images, plugins, audio and fonts made for Roblox | Free and paid (USD sales need a seller account) | Governed by Roblox Terms of Use. Uploaders must be the original creator. Audio you can distribute is SFX under 10 seconds | https://create.roblox.com/docs/production/creator-store |
| **Textures.com** | Photo textures and scans | Free credits/day + paid | Own licence: use in products, no redistribution of textures as files; AI training banned (**unverified**) | https://www.textures.com |

## What the licences mean

| Licence | Commercial game? | Credit needed? | Gotchas |
|---|---|---|---|
| CC0 | Yes | No | No warranty. The uploader might not really own it, so prefer trusted sources (Kenney, Quaternius, Poly Haven) |
| CC BY 3.0/4.0 | Yes | **Yes**: author, title, licence and link | Keep a credits list as you go. Put it in the game description or an in-game credits screen |
| CC BY-SA | Yes | Yes | Changed versions of the asset must be shared under the same licence |
| CC BY-NC | **No** | Yes | Rules out anything with game passes, dev products or ads |
| GPL (art) | Unclear for closed-source games | Yes | OpenGameArt itself says to avoid it unless you'd open-source the project |
| Fab Standard / Unity EULA / Envato | Yes | Usually no | No raw-file redistribution: never in a public repo, mod kit or "free model" upload |
| Custom ("royalty-free, no resale") | Usually yes | Varies | Read it. Many ban reselling the raw files or using them in NFTs or AI training |

## Bringing assets into each engine

| Target | Preferred format | Notes |
|---|---|---|
| **Roblox** | FBX (full 3D Importer features) or OBJ; PNG textures; glTF import supported (**unverified** feature parity) | Max **20,000 triangles per mesh**; MeshPart ≤ 2,048 studs per axis; use `SurfaceAppearance` for PBR (Color, Normal, Metalness, Roughness). Rescale in Blender first. See [[3D Modelling & Blender for Roblox]] |
| **Godot 4** | **glTF 2.0 (.glb)** — Godot's first-class format; `.blend` imports directly if Blender path is set; FBX via built-in ufbx importer (Godot 4.3+) | Use import scripts to set collision (`-col`, `-colonly` name suffixes) |
| **Unity 6** | FBX (most common), glTF via glTFast package | Set *Apply Transform* on export; check scale factor 1; URP/HDRP material conversion needed for Fab/Unreal assets |
| **Unreal / UEFN** | FBX, glTF, USD; Fab plug-in imports directly | Nanite for high-poly; Fab assets drop straight in |
| **Web (three.js, Babylon)** | **GLB** with Draco or meshopt compression, KTX2 textures | Use `gltf-transform` CLI to compress; keep total under ~5–10 MB for fast loads |
| **Desktop app (WPF/WinUI) 3D previews** | Pre-rendered PNG/WebP | Rendering 3D inside a utility rarely pays off; render turntables in Blender |

## Roblox-specific cautions
- **Free models can carry scripts.** Toolbox models can contain hidden backdoors or `require()` calls to outside modules (often obfuscated, or hidden in deep folders or with whitespace names). Check every Script and ModuleScript before you publish, or strip scripts entirely. Search the place for `require(`, `getfenv`, `loadstring` and `MarketplaceService` after inserting. See [[Roblox Dev Tooling]] and [[Client-Server Architecture and Remote Security]].
- Uploading third-party assets (meshes, images, audio) to Roblox still goes through **moderation** and the Community Standards. CC0 doesn't exempt you from those.
- **Audio:** you can only *distribute* SFX under 10 seconds on the Creator Store (13+, ID-verified, good standing). Import limits are **2,000 audio files per 30 days ID-verified, 100 unverified**. Use CC0 or CC-BY sounds from freesound and credit them. See [[Sound Effects and Music Sources and Licences]].
- Mixamo animations need retargeting to the R15 rig. Export via Blender (see [[3D Modelling & Blender for Roblox]]).
- Don't re-upload CC0 packs to the Creator Store as your own work. Use them in *your* game.
- Fab/Unity assets in a Roblox game are fine under their standard licences (embedded use), but **publishing them as free models** on the Creator Store is redistribution — don't.

### Creator Store selling rules (re-checked 2026-11-28)

If you ever turn your own kit into a product on the Roblox Creator Store:

| Rule | Value |
|---|---|
| What can be sold for USD | Models and plugins |
| Price range | Models **USD 2.99–249.99**; plugins **USD 4.99–249.99** |
| Revenue share | Docs say sellers get **100% of net proceeds** (only taxes and payment processing deducted); a separate economics page says "up to 90%" — check the dashboard |
| Seller account | Needed for USD prices; administered through **Stripe** |
| Ownership | Only assets owned by an **individual user account**; group-owned assets are ineligible |
| Account age | At least 2 days old to share assets |
| Payout | Revenue sits in a **30-day escrow** as Pending before it becomes available |
| Licence content | Only sell what you made. CC0 bases are legally usable, but sell your *modified* work, credit sources, and never upload Fab/Unity/Envato items — that's raw-file redistribution |

### Toolbox model audit script (Studio command bar)

Not run — check before use.

```lua
-- Select the inserted model in Explorer, then run in the command bar.
local Selection = game:GetService("Selection")
local suspicious = { "require%s*%(", "getfenv", "setfenv", "loadstring", "MarketplaceService", "HttpService", "TeleportService", "string%.reverse", "\\%d%d%d" }
for _, root in Selection:Get() do
	for _, inst in root:GetDescendants() do
		if inst:IsA("LuaSourceContainer") then
			local ok, src = pcall(function() return inst.Source end)
			if ok then
				for _, pat in suspicious do
					if string.find(src, pat) then
						warn(("[audit] %s matches %q"):format(inst:GetFullName(), pat))
					end
				end
			end
			print(("[audit] script found: %s (%d chars)"):format(inst:GetFullName(), ok and #src or -1))
		end
	end
end
```

Any script in a model you only wanted for its mesh is a reason to delete the script. Any hit on `require(` with a number is a likely backdoor.

## Decision guide

| You need… | Go to | Why |
|---|---|---|
| A complete stylised prototype kit (props + characters) | Kenney, Quaternius, KayKit | Consistent style, CC0 |
| Realistic textures and skies | Poly Haven, ambientCG | CC0 PBR at high res |
| Humanoid animations | Mixamo | Free, huge, retarget to R15/Unity Humanoid/Godot skeleton |
| One specific realistic prop | Fab (free filter) → Sketchfab (CC BY/CC0 filter) | Largest catalogues |
| Unity-centric tools/VFX | Unity Asset Store | Deep tooling ecosystem |
| Pixel art / 2D tilesets | itch.io, Kenney, OpenGameArt | Per-asset licences — check |
| Roblox-ready meshes with correct scale | Creator Store (inspect scripts!) or your own Blender exports | Saves conversion; security risk |
| Assets you can resell as a template | Only your own work or CC0 | Everything else bans raw redistribution |

## Workflow tip

Keep a `CREDITS.md` (or a note in this vault) for every project with columns *Asset | Author | Licence | URL | Where used | Date downloaded*. It takes minutes per asset and saves you from a takedown later. Save the licence page as PDF for anything with custom terms.

```markdown
| Asset | Author | Licence | URL | Where used | Date |
|---|---|---|---|---|---|
| Fantasy Props MegaKit | Quaternius | CC0 | https://quaternius.com/... | Lobby props | 2026-11-27 |
| Sword icon | Lorc (game-icons.net) | CC BY 3.0 | https://game-icons.net/... | Inventory | 2026-11-27 |
```

## Worked example — a tycoon map from CC0 kits, shipped on Roblox

Goal: a tycoon map (conveyors, droppers, buildings, trees, coins) built in a week with free assets, in a game that sells passes.

1. **Pick one primary style.** Kenney **City Kit** and **Conveyor Kit** for buildings and machines; Quaternius **Ultimate Nature** for trees. Both CC0 (licence stated on each pack page). Download each pack's `License.txt` into `licence-proof/` with today's date (2026-11-28).
2. **Reject on licence.** A Sketchfab "low poly factory" marked **CC BY-NC** looked perfect → rejected (game passes make it commercial). A Fab free item under the Standard Licence → allowed in the game, but noted "do not republish on Creator Store".
3. **Unify the look in Blender.** Import FBX/GLB, swap every material to one shared 256×256 palette atlas, scale against a 1-stud reference cube, apply transforms, merge each machine into ≤ 3 meshes. Triangle counts: dropper 640, conveyor segment 180, building 2,400 — all far under 20k.
4. **Export** FBX with the settings in [[3D Modelling & Blender for Roblox]]; one FBX per machine.
5. **Import** with the 3D Importer; set `CollisionFidelity` to `Box` for decorations and `Hull` for conveyors players touch; anchor everything.
6. **Coins and UI.** Coin icon from Kenney's UI pack (CC0) recoloured to `#FFC800`; shop icons from game-icons.net (CC BY 3.0) → credit line added.
7. **Sounds.** Kenney "Interface Sounds" (CC0) for purchases; a freesound conveyor loop under **CC BY 4.0** → credit author + licence + link in the Credits panel.
8. **Audit and credit.** Run the audit script above on anything from the Toolbox (here: none). `CREDITS.md` lists Kenney, Quaternius (no credit required, listed anyway), game-icons.net and the freesound author.
9. **Publish.** Experience description ends with "Credits: icons by game-icons.net (CC BY 3.0); conveyor sound by AUTHOR (CC BY 4.0) via freesound." — replace AUTHOR with the real username.

## What great looks like (acceptance checklist)

- [ ] **One art direction:** a style sheet (palette, outline or not, texel density, shading model, proportions) and every asset conforms — recoloured, re-textured or rejected if not.
- [ ] **Licence per file, not per site:** `CREDITS.md` row for every pack/item with licence, URL, date and where used; NC/ND/GPL-art items absent.
- [ ] **Provenance checked:** CC0/CC BY items come from the original creator's page (not a re-upload); suspicious "free" versions of paid assets rejected.
- [ ] **Budgets met:** triangles, texture size and draw calls per platform (Roblox 20k tris/mesh, 1024 textures; mobile 3D props ~500–5k tris; web GLB total ~5–10 MB).
- [ ] **Scale and pivots correct:** consistent unit scale (1 Roblox stud ≈ 0.28 m; Godot/Unity 1 unit = 1 m), pivots at base centre for props, forward axis consistent.
- [ ] **No raw marketplace files** in public repos, mod kits, Creator Store uploads or downloadable builds outside the packed game.
- [ ] **Toolbox/Creator Store models audited** — scripts removed or reviewed.
- [ ] **Credits shown** in-game or in the store description where required (CC BY), and a licences page for the rest.

## Art-direction unification recipe (making 3 free packs look like 1 game)

1. **Pick the hero pack** (the one closest to the target look); everything else conforms to it.
2. **Palette atlas:** replace all materials with one 256×256 (or 64×64) palette texture; remap UVs into swatches. Kenney and KayKit already work this way.
3. **Shared shading:** one toon or unlit-ish material in the engine; same rim light/outline for everything.
4. **Normalise scale:** a reference character in each engine; scale props against it, apply transforms.
5. **Normalise detail:** decimate or remodel overly detailed items; add bevels to overly simple ones.
6. **Lighting and post:** one colour grade (LUT/`ColorCorrectionEffect`/Godot Environment) ties remaining differences together.
7. **Review in context**, not in a gallery: screenshots of a real scene at gameplay camera distance.

## Batch-optimising GLB for web and Godot (gltf-transform, not run — check before use)

```bash
npm i -g @gltf-transform/cli

# Inspect sizes and draw calls first
gltf-transform inspect props/barrel.glb

# One-shot optimisation: dedupe, weld, simplify, meshopt-compress, resize and KTX2-compress textures
gltf-transform optimize props/barrel.glb out/barrel.glb \
  --compress meshopt --texture-compress ktx2 --texture-size 1024 --simplify true

# Batch every file in a folder (PowerShell)
# Get-ChildItem props\*.glb | % { gltf-transform optimize $_.FullName "out\$($_.Name)" --compress meshopt --texture-size 1024 }
```

- three.js needs the `MeshoptDecoder` (and KTX2 loader) registered on `GLTFLoader` to read compressed files.
- Godot 4 imports meshopt/KTX2 support varies by version — for Godot, skip `--compress` and `--texture-compress` and let Godot's own VRAM compression handle textures (**unverified** per 4.x version).
- Keep the uncompressed GLB in `art-src/` as the master.

## Mixamo → engine quick paths

| Target | Steps |
|---|---|
| **Unity** | Download FBX "With Skin" for the character, animations "Without Skin"; import → Rig: **Humanoid** (create avatar from the skinned model, copy to the animations) → Animator Controller |
| **Godot 4** | Import FBX (ufbx) or convert to GLB in Blender; use a **BoneMap** with `SkeletonProfileHumanoid` in the import dialog to retarget; set loop mode on cycles |
| **Roblox** | Blender → retarget onto an R15 rig (Roblox's Blender plugin / Rig Builder), export animation, upload via Animation Editor; or use Roblox's animation import for R15-compatible FBX (**unverified** 2026 details). See [[Animation and VFX in Roblox]] |
| **Web (three.js)** | Convert FBX to GLB in Blender (merge animations as NLA strips/actions); play with `AnimationMixer` |

"In place" option on Mixamo for locomotion cycles if the engine moves the character; root motion only if the controller expects it.

## AI-training and NFT clauses (quick check, 2026-12)

| Source | AI training allowed? | Notes |
|---|---|---|
| CC0 (Kenney, Poly Haven, ambientCG, Quaternius) | Yes (no restriction) | Poly Haven states it explicitly |
| Megascans (Fab, terms updated 2026-11) | Yes per Quixel's announcement | Other Fab items: read the listing |
| Unity Asset Store | **No** without consent from the provider/Unity | Unity support article + Asset Store terms |
| CraftPix, many itch.io packs | Often banned | Read each licence; some also ban NFTs |
| Textures.com | Reported banned (**unverified**) | Read before using in AI pipelines |
| CC BY | Not restricted by the licence itself | Attribution and dataset-licence questions remain |

This matters if a pipeline feeds assets into AI tools (texture upscalers, style transfer, model fine-tuning) — see [[AI Tools for Devs & Artists]].

## Second worked example — a three.js product showcase page using free 3D assets

Goal: a landing-page hero where a 3D desk scene shows off a productivity app on a laptop screen; must load in < 2 s on 4G.

1. **Assets:** desk, lamp, plant from Poly Haven (CC0); laptop from a Sketchfab model under **CC BY 4.0** (credit required); HDRI from Poly Haven (CC0, 1K version).
2. **Licence trail:** Sketchfab page screenshot saved; credit "Laptop by AUTHOR (CC BY 4.0)" placed in the site footer's "Credits" link — replace AUTHOR with the real name.
3. **Unify:** in Blender, join meshes per object, bake to one 1024 atlas, apply transforms, export GLB.
4. **Optimise:** `gltf-transform optimize --compress meshopt --texture-compress ktx2` → 1.1 MB total scene.
5. **Screen texture:** a real app screenshot (not AI-made) as a `MeshBasicMaterial` map so it stays bright.
6. **Performance:** lazy-load the canvas after LCP; poster image fallback for `prefers-reduced-motion` and low-end devices; pause rendering when off-screen ([[Web Performance and Core Web Vitals]], [[Animation and Cool Effects on the Web]]).
7. **Accessibility:** canvas `aria-hidden`, adjacent text describes the product; no essential info only in 3D.

## Common AI mistakes with free assets

| Mistake | Fix |
|---|---|
| "It's on Sketchfab/itch, so it's free to use" | Check the per-item licence; drop NC |
| Telling users Megascans are UE-only or paid (outdated by 2026-11) | Fab Standard: any engine, free again as of 2026-11 — verify the listing |
| Recommending ripped "models resource" assets | Copyrighted; never |
| Putting Fab/Unity files in a public sample repo | Private repo or CC0 replacements |
| Uploading CC0 packs to the Creator Store as own work | Use them inside your game only |
| Ignoring scale (Roblox studs vs metres) | Scale against a reference rig |
| Assuming Mixamo animations retarget to R15 automatically | Retarget in Blender or with Roblox tools |
| Using 8K textures from Poly Haven in a mobile game | Download the 1K/2K variant |

## Pitfalls
- **Mixing art styles** from five free packs. Pick one primary source (e.g. all Quaternius) and recolour the rest to match.
- **Ignoring polycount and texture size** on Sketchfab/Fab models built for film. Decimate in Blender before Roblox import (20k tris cap) or mobile builds.
- **Ripping assets from other games** ("models resource" sites) — copyrighted, gets games taken down.
- **Missing one NC licence** inside an otherwise CC BY collection.
- **Free Fab giveaways:** you must *claim* them during the window; claimed items stay in your library under the listed licence.
- **Storing paid marketplace assets in public GitHub** — that's redistribution. Use private repos or Git LFS.
- **Assuming "Unity Asset Store = Unity only"** — standard EULA assets can go elsewhere; Companion-licence ones can't.
- **Selling a CC0 pack "as is" on the Creator Store** — legal under CC0 in principle, but against Roblox's original-creator rule and bad for your reputation. Sell work you made.
- **Group-owned games using personally uploaded assets for paid kits** — Creator Store USD sales only work for individual-owned assets.

## FAQ

**Do I have to credit Kenney or Quaternius?** No, both are CC0. Crediting them anyway is polite and costs nothing.

**Can I use Fab or Unity Asset Store models in my Roblox game?** Yes under the standard licences, embedded in your game. Don't publish them as Creator Store models or share the raw files.

**Is a Sketchfab model free to use if it's downloadable?** Only under its stated licence. CC BY needs credit; CC BY-NC rules out any game with purchases; paid models use Sketchfab's Standard licence.

**Can I sell a game made entirely from CC0 assets?** Yes. CC0 allows commercial use with no conditions. You can't claim you made the raw assets.

**Are Mixamo animations OK in a paid Roblox or Steam game?** Yes, royalty-free in commercial projects; just don't distribute the raw FBX files as an animation pack.

**What makes a Toolbox model dangerous?** Scripts — especially `require()` with a number, `getfenv`, `loadstring` or obfuscated strings. Strip scripts you don't need and run the audit above.

**How much can I charge for a model on the Creator Store?** USD 2.99 to 249.99 for models (plugins from 4.99), with payouts held 30 days.

**Which free source has the most consistent style?** Kenney for everything stylised and flat; Quaternius for low-poly characters and nature. Pick one and recolour the rest.

**Are Megascans free in 2026?** As of 2026-11-12 the full Megascans library is back on Fab's free shelf under the Fab Standard License (any engine, commercial use, no standalone redistribution), per news reports of Quixel's announcement. Check the listing before relying on it.

**Can I train an AI model on free game assets?** CC0 yes; Megascans now yes per Quixel's updated terms; Unity Asset Store content no without consent; many itch.io/CraftPix licences no. Read each licence.

**Where can I get consistent stylised characters with animations for free?** Quaternius and KayKit character packs (CC0, many rigged and animated) plus Mixamo for extra humanoid animations.

## Unverified / changes fast
- Megascans free status (news of 2026-11-12/13; confirm on Fab) and Fab giveaway cadence.
- gltf-transform flags in the current CLI; Godot's meshopt/KTX2 import support per version; Roblox R15 animation import details.
- KayKit per-pack licence, ambientCG and Kenney asset counts, Textures.com AI-training clause.
- Roblox glTF import feature parity.
- Unity Asset Store asset count ("13,000+ top-rated" marketing figure).

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — open games that show how CC0 kits are credited and organised.
- [[Reference Repos - Roblox and Luau]] — Roblox projects with clean asset folders.
- [[Postmortems - Supply Chain and Update Failures]] — why untrusted third-party code (Toolbox backdoors) matters.
- Kenney support and licence: https://kenney.nl/support
- Poly Haven licence: https://polyhaven.com/license
- Fab licences and pricing: https://dev.epicgames.com/documentation/fab/licenses-and-pricing-in-fab
- Roblox — sell on the Creator Store: https://create.roblox.com/docs/production/sell-on-creator-store

## Sources
- Creator Store selling rules re-checked 2026-11-28 (price floors, 100% net proceeds wording vs "up to 90%", Stripe seller account, individual accounts only, 30-day escrow): https://create.roblox.com/docs/production/sell-on-creator-store , https://create.roblox.com/docs/production/monetization/economics
- Kenney licence: https://kenney.nl/support
- Quaternius: https://quaternius.com/packs/fantasypropsmegakit.html , https://quaternius.itch.io/ultimate-platformer-pack , https://licenseorg.com/guide/3d-assets/quaternius
- Poly Haven: https://polyhaven.com/license , https://polyhaven.com/faq
- Mixamo: https://helpx.adobe.com/au/creative-cloud/faq/mixamo-faq.html , https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775
- Fab licences (Standard and CC BY; other engines allowed): https://dev.epicgames.com/documentation/fab/licenses-and-pricing-in-fab , https://www.unrealengine.com/en-US/blog/fab-epics-new-unified-content-marketplace-launches-today , https://forums.unrealengine.com/t/fab-com-free-assets-license-question/2337478 (2026-11)
- Megascans free report: https://creativebloq.com/news/the-worlds-biggest-library-of-scanned-assets-for-3d-artists-is-now-free-and-it-seems-that-this-time-its-for-good (2026-11)
- Unity Asset Store in other engines: https://support.unity.com/hc/en-us/articles/34387186019988-Can-I-use-assets-from-the-Asset-Store-with-other-engines , https://unity.com/legal/as-terms , https://gamefromscratch.com/using-asset-store-assets-in-other-engines-is-it-legal/ (2026-11)
- OpenGameArt FAQ: https://opengameart.org/content/faq
- itch.io licence practices: https://itch.io/game-assets/newest/code-unlicense/free , https://www.lilachbullock.com/where-to-get-free-game-assets/
- Sketchfab: https://sketchfab.com/blogs/community/refine-downloadable-model-searches-with-new-license-filters , https://sketchfab.com/blogs/community/an-introduction-to-creative-commons-licenses , https://help.sketchfab.com/en/articles/16152215-crediting-users-for-3d-model-downloads
- freesound: https://www.freesound.org/help/faq , https://licenseorg.com/guide/music-audio/freesound
- Roblox Creator Store: https://create.roblox.com/docs/production/creator-store
- Roblox audio limits (2,000 / 100 per 30 days): https://create.roblox.com/docs/en-us/audio/assets (2026-11)
- ambientCG, Poly Pizza, KayKit, CraftPix: from knowledge, not re-checked 2026-11
- Megascans free again on Fab (listing updates finished 2026-11-12), AI training permitted, refunds, Bridge/Mixer status, fetched 2026-12-01: https://digitalproduction.com/2026/11/13/quixel-megascans-free-again , https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time
- Unity Asset Store AI-training restriction, searched 2026-12-01: https://support.unity.com/hc/en-us/articles/16455448218516-Can-I-use-assets-to-train-AI-models
- gltf-transform CLI: https://gltf-transform.dev/cli (from knowledge, 2026-12)

## Related
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Sound Effects and Music Sources and Licences]]
- [[3D Modelling & Blender for Roblox]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[Game Engine Picker]] · [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Scope Control and Game Jams]]
- [[Roblox Dev Tooling]] · [[Client-Server Architecture and Remote Security]] · [[Tools & Assets MOC]]
- [[Animation and VFX in Roblox]] · [[Free Models, Plugins and Backdoors - Staying Safe]] · [[Animation and Cool Effects on the Web]] · [[Texture and VFX Tools]]
