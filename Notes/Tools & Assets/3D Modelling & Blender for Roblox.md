---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, 3d-modelling]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Blender 5.2 LTS/5.3, Blockbench, MagicaVoxel, texturing tools and must-have add-ons, plus exact export settings and budgets for Roblox (FBX, 20k tris, SurfaceAppearance, avatars), Godot (glTF), Unity (FBX) and the web (GLB + compression)."
use-when: ["modelling props, pets or characters for a Roblox game", "exporting from Blender without scale or rig problems", "choosing a texturing tool", "cleaning up AI-generated or downloaded meshes", "getting models into Godot, Unity or three.js"]
stack: [blender, blockbench, roblox, godot, unity, threejs]
level: intermediate
verified: 2026-11-28
---

# 3D Modelling & Blender for Roblox

The modelling tools, the add-ons worth installing, and the export settings that stop meshes arriving in Studio (or Godot/Unity/the web) at the wrong scale or with broken rigs.

> [!summary] TL;DR
> - **Blender 5.2 LTS** (2026-07, supported to 2028-07) for production; **5.3** (2026-11) is newest but not LTS. Free, GPL.
> - **Blockbench** (free, GPL) for blocky/stud pets and props; **MagicaVoxel** for voxel art.
> - **Roblox export:** FBX, Path Mode *Copy* + *Embed Textures*, *Apply Scalings: FBX Unit Scale* (or 0.01 scale for character/accessory workflows), **Add Leaf Bones off**, Bake Animation off unless animating. **≤ 20,000 triangles per mesh**.
> - **Godot:** export **glTF 2.0 (.glb)**. **Unity:** FBX with *Apply Transform*. **Web:** GLB + Draco/meshopt + KTX2 via `gltf-transform`.
> - Texturing: Blender itself + free **ArmorPaint/Material Maker**, or paid **Substance 3D Painter**. Use one atlas per prop.
> - Apply transforms (Ctrl+A), set origin, and test-import one prop early.

## Use this note when
- You're making or fixing 3D assets for a Roblox game, Godot/Unity game or a web 3D scene.
- An import arrives 100× too big, rotated 90°, or with extra bones.
- You're picking add-ons or a texturing tool.
- Wrong note? Where to *download* models: [[Free Game Assets & Licences]]. AI mesh generators: [[AI Tools for Devs & Artists]]. Shaders/VFX: [[Shaders and VFX Basics]]. Roblox performance budgets: [[Performance, Streaming and Mobile]].

## Core apps

| Name | What it's for | Free/Paid | Licence | Formats | Link |
|---|---|---|---|---|---|
| **Blender** | Full 3D suite: modelling, sculpting, UVs, rigging, animation, baking, geometry nodes. The standard tool for Roblox meshes. **5.2 LTS** (July 2026, supported to July 2028) is the safe production pick. **5.3** (November 2026) is the newest regular release | Free | GPL open source (your models are yours) | FBX, glTF/GLB, OBJ, USD, STL, Alembic | https://www.blender.org/releases/5-2/ |
| **Blockbench** | Low-poly and boxy modelling with pixel-art texturing in the app. Great for stylised props, pets and blocky characters; has animation and Minecraft/Bedrock formats | Free | GPL-3.0. Plugins may use any licence | OBJ, glTF, FBX (plugin), .bbmodel | https://www.blockbench.net |
| **MagicaVoxel** | Voxel modelling and rendering | Free | Proprietary freeware (commercial use of your output allowed — **unverified**) | .vox, OBJ, PLY | https://ephtracy.github.io |
| **Asset Forge** | Kitbash blocks into low-poly props/vehicles fast | Paid (~$20 standard / ~$40 deluxe, **unverified**) | Commercial | OBJ, FBX, glTF | https://assetforge.io |
| **Roblox Blender plugin** | Links your Roblox account and sends selected objects from Blender straight into an open Studio session (built on Open Cloud) | Free | Open source on GitHub (Roblox once called it sample code) | — | https://create.roblox.com/docs/art/modeling/roblox-blender-plugin |
| **Roblox Studio built-ins** | 3D Importer, Avatar Setup (auto-rig/skin/cage), Animation Editor, Mesh/Material generators | Free | Roblox terms | FBX, OBJ, glTF (**unverified** parity) | https://create.roblox.com/docs/art/modeling |
| **Maya / 3ds Max / Cinema 4D** | Industry tools | Paid subscriptions; Maya Indie (~$300/yr, revenue cap, **unverified**) | Commercial | FBX | — |

## Texturing tools

| Name | What it's for | Free/Paid | Notes | Link |
|---|---|---|---|---|
| Blender Texture Paint + baking | Hand-painting, baking AO/normal from high to low poly | Free | Enough for stylised Roblox art | — |
| **Substance 3D Painter** (Adobe) | Industry-standard PBR painting, smart materials | Paid (Steam perpetual ~$150 or Adobe subscription, **unverified** 2026) | Export presets for Unity/Unreal; for Roblox export Base Color, Normal (OpenGL), Metalness, Roughness | https://www.adobe.com/products/substance3d/apps/painter.html |
| **ArmorPaint** | Substance-like PBR painting | Paid builds ~$20; source on GitHub (zlib) | Good budget option | https://armorpaint.org |
| **Material Maker** | Node-based procedural materials (Substance Designer-like), built on Godot | Free | MIT | https://www.materialmaker.org |
| **Poly Haven / ambientCG** | CC0 PBR textures | Free | See [[Free Game Assets & Licences]] | https://polyhaven.com |
| **Krita / Photopea** | Paint and fix texture maps | Free | See [[Design & Prototyping Tools]] | — |

## Blender add-ons worth knowing

| Name | What it's for | Free/Paid | Notes | Link |
|---|---|---|---|---|
| Rigify | Bundled auto-rigger for humanoids and creatures. Turn it on in Preferences > Add-ons | Free (bundled) | Rename the bones to match R15 if you're targeting Roblox avatars | https://app.cinevva.com/guides/best-blender-addons-game-developers |
| Auto-Rig Pro | Fast rigging, retargeting (for example Mixamo to your rig) and game-engine export presets | Paid, about $40 one-time | The paid add-on that makes the biggest difference for game animators | https://app.cinevva.com/guides/best-blender-addons-game-developers |
| TexTools | UV tools, texel density and quick bakes | Free | | https://app.cinevva.com/guides/best-blender-addons-game-developers |
| UVPackmaster 4 | GPU UV packing for tight texture atlases | Paid, about $55 | Worth it if you atlas many props | https://app.cinevva.com/guides/best-blender-addons-game-developers |
| LODGen / LODify | Automatic level-of-detail meshes | Free | Roblox also auto-LODs, but hand LODs help for big scenes | https://app.cinevva.com/guides/best-blender-addons-game-developers |
| Hard Ops / Boxcutter, MACHIN3tools | Hard-surface modelling speed-ups | Hard Ops/Boxcutter paid, MACHIN3tools partly free | Good for weapons, machines and buildings | https://kitbash3d.com/a/blog/best-plugins-for-blender |
| Batch FBX/glTF exporters | Export each selected object to its own file | Free options exist | Saves time when you're shipping a prop kit | https://dev.to/vesper_finch/5-free-blender-addons-for-game-asset-workflows-3bb8 |
| Blender MCP | Lets AI agents (Claude Code etc.) inspect and script your Blender scene | Free | Review scripts it runs; save first | — |

Most add-ons now install as **Blender Extensions** (Get Extensions in Preferences, or extensions.blender.org). Check each one says it supports your Blender version before installing.

## Roblox export checklist (Blender to FBX)

From the Roblox Creator Docs:

- **Format:** `.fbx` gets the full 3D Importer feature set.
- **Path Mode:** Copy, with **Embed Textures** on.
- **Transform > Apply Scalings:** "FBX Unit Scale". Character and accessory pages use a **0.01** scale unless your scene already uses 0.01 unit scaling. If it imports at 100x, see Roblox's Blender scaling guide.
- **Armature:** turn **Add Leaf Bones** off.
- **Bake Animation:** off, unless you're exporting keyframed animation (walk cycle, facial).
- **Budgets:** **20,000 triangles per mesh** (Studio decimates anything over that). MeshPart size up to 2,048 studs on each axis. Texture maps: the docs disagree (1024² on one version, up to 4096² on a May 2026 version), so check the texture spec page and use smaller maps for performance.

### Roblox materials and avatars
- **SurfaceAppearance** takes ColorMap, NormalMap, MetalnessMap, RoughnessMap (PBR). Normal maps are **OpenGL (Y+)** convention (**unverified** — test with a known normal map). *Re-checked 2026-11-28: the texture specifications page says Roblox only supports OpenGL-format tangent-space normal maps, so DirectX (Y−) maps from Unreal-style presets must be flipped on the green channel.*
- Use **1 SurfaceAppearance per MeshPart**; share textures across parts with the same asset ID so they load once.
- **Layered clothing / accessories** need an inner and outer **cage** mesh with matching UVs; use Roblox's templates. Avatar bodies must follow R15 part names and the avatar body specs.
- **Avatar Setup** in Studio can auto-rig, skin and cage a mesh — faster than hand rigging for simple characters.
- Scale reference: a default R15 character is about **5–5.5 studs tall** (**unverified** exact for current rigs). Model a reference block in Blender at that height.

### Roblox texture facts (re-checked 2026-11-28)

The texture specifications page was re-read on 2026-11-28. It still contradicts itself, so plan for the smaller number.

| Item | What the page says | What to do |
|---|---|---|
| Max resolution | General guidance says up to 4096×4096; the UV mapping section says texture maps max out at 1024×1024. DevForum reports going back years say larger uploads are shrunk to 1024 | Author at 2048 if you like, but **export at 1024×1024 or smaller** and check it in Studio |
| Albedo / ColorMap | RGB, 24-bit | PNG; alpha only if you need cut-outs (set `AlphaMode`) |
| Normal | RGB, 24-bit, **OpenGL tangent space** | In Substance, pick the OpenGL normal export; in Blender, bakes are OpenGL by default |
| Roughness | Single-channel greyscale, 8-bit | Export as greyscale PNG, not RGB with three equal channels (wastes memory) |
| Metalness | Single-channel greyscale, 8-bit | Mostly black (0) for stylised art; only true metals at 255 |
| Emissive mask | Single-channel greyscale, 8-bit | Used with `SurfaceAppearance` emissive settings |
| Upload formats | `.png`, `.jpg`, `.tga`, `.bmp` | PNG for anything with alpha or flat colour; JPG only for photo-like albedo |

**Texture memory rule of thumb:** a 1024² RGBA texture is about 4 MB uncompressed in memory before GPU compression. Ten unique 1024² maps on one pet (colour, normal, roughness, metalness for three parts) can cost more memory than the whole rest of a small map. Share one atlas and one `SurfaceAppearance` asset across every pet of the same family.

### Clean-up pipeline for AI-generated or downloaded meshes

AI meshes (Roblox Cube, Meshy, Tripo, Rodin) and photogrammetry scans arrive as dense triangle soup with baked lighting in the texture. A repeatable clean-up:

1. **Import and measure.** File → Import → glTF/FBX/OBJ. Check *Statistics* overlay: triangle count, objects, materials. Anything above 20k must come down.
2. **Fix scale and orientation.** Scale to your stud reference block (1 stud = 0.28 m if you work in metres at Roblox's usual 1 stud ≈ 28 cm conversion — **unverified** exact figure; just match your reference block), rotate upright, *Apply All Transforms*.
3. **Merge by distance** (M → By Distance, 0.0001 m) to weld split vertices; *Recalculate Outside* normals.
4. **Retopology.** For organic shapes: duplicate, *Remesh* (Voxel, size chosen so the result is ~2× target tris), then *QuadriFlow* or *Decimate (Collapse)* to target. For hard-surface: re-model low poly over the top with snapping.
5. **UV unwrap** the low poly: Smart UV Project (angle 66°, island margin 0.02) or mark seams and *Unwrap*. Pack with UVPackmaster or the built-in packer.
6. **Bake** from the high poly to the low poly: Base Color (Diffuse, colour only — untick Direct/Indirect), Normal (OpenGL, tangent), and optionally AO multiplied into the albedo for a stylised look. Cage extrusion ~0.02 m.
7. **Delight the albedo.** AI textures have baked shadows; flatten them with a levels pass in Krita/Photopea or repaint in Blender Texture Paint.
8. **Triangulate** (Ctrl+T, Beauty) so you, not the importer, decide the diagonals.
9. **Check against budget**, export with the FBX settings above, and test-import.

### Licences of the meshes you start from

A model you remix inherits its licence. Check before you open it in Blender, not after shipping.

| Source | Licence (2026-11) | Paid game OK? | Attribution | Notes |
|---|---|---|---|---|
| Your own Blender/Blockbench work | Yours (Blender's GPL does not cover output) | Yes | No | Blender Foundation states output is yours |
| Kenney, Quaternius, Poly Haven models | CC0 | Yes | No | See [[Free Game Assets & Licences]] |
| Sketchfab "CC BY" models | CC BY 4.0 | Yes | **Yes** — name, licence, link in credits | Check each model's own licence badge |
| Sketchfab "CC BY-NC" | Non-commercial | **No** | — | Not even in a free game with paid passes |
| Fab / Unreal Marketplace "Standard" licence | Standard Licence | Yes in your game | No | Not allowed to resell as raw assets, e.g. on the Creator Store |
| Roblox Creator Store free models | Roblox Terms of Use | Inside Roblox only | No | Can't export to Unity/Godot; may contain scripts — inspect |
| AI generators | Per tool plan; most paid tiers grant commercial use | Usually on paid plans | Varies | See [[AI Tools for Devs & Artists]] |

## Exports for other engines

| Target | Settings |
|---|---|
| **Godot 4** | File → Export → **glTF 2.0 (.glb)**, +Y Up, *Apply Modifiers*, include custom properties if you use import hints. Or save `.blend` in the project with Blender path set in Editor Settings (Godot runs the exporter). Name suffixes `-col`, `-colonly`, `-noimp` control collision on import |
| **Unity 6** | FBX: *Apply Scalings: FBX All*, Forward **−Z**, Up **Y**, *Apply Transform* ticked (experimental flag), Add Leaf Bones off. In Unity: Scale Factor 1, Convert Units on |
| **Unreal / UEFN** | FBX or glTF; Unreal uses centimetres, so set Blender unit scale 0.01 or export with FBX Unit Scale and check |
| **Web (three.js / Babylon / model-viewer)** | GLB, then `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp` (or ktx2). Aim < 5 MB per hero model |
| **Desktop app preview images** | Render a turntable/PNG in Eevee; don't ship a 3D engine in a utility app just for a logo |

### Code: batch-apply transforms and export each object to FBX (Blender Python, not run)

```python
import bpy, os

out_dir = bpy.path.abspath("//export_fbx")
os.makedirs(out_dir, exist_ok=True)

for obj in [o for o in bpy.context.selected_objects if o.type == "MESH"]:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.export_scene.fbx(
        filepath=os.path.join(out_dir, f"{obj.name}.fbx"),
        use_selection=True,
        apply_scale_options="FBX_SCALE_UNITS",
        path_mode="COPY", embed_textures=True,
        add_leaf_bones=False, bake_anim=False,
    )
```

## Practical tips
- Pick one scene scale and stick to it, apply all transforms (Ctrl+A) and set the origin before export. Test-import one prop early to confirm the size in studs.
- Name meshes and materials clearly. The names carry through to Studio.
- Use one material or texture atlas per prop to keep draw calls down.
- For blocky, stud-style pets and props, Blockbench is faster than Blender. Export OBJ or glTF, then clean up in Blender.
- Mixamo animations: retarget onto an R15-compatible rig in Blender, then import with the Animation Editor. See [[Free Game Assets & Licences]].
- AI-generated meshes (Roblox Cube, Meshy, Tripo) usually need retopology and a triangle check before import. See [[AI Tools for Devs & Artists]].
- Use **Decimate** (collapse) for quick reductions; **Remesh/QuadriFlow** + bake normals for AI or scanned meshes.
- Stylised Roblox look: low poly + flat or gradient colour textures (palette atlas) beats noisy PBR on phones.
- Pivot at the bottom-centre for props that sit on the floor; at the hinge for doors.

## Budgets cheat sheet (guidelines)

| Asset | Roblox (mobile-friendly) | Godot/Unity indie (PC) | Web hero |
|---|---|---|---|
| Small prop | 100–1,000 tris, 256–512² texture | 500–3,000 tris | 1–5k tris |
| Pet / creature | 1,000–5,000 tris, 512–1024² | 5–15k tris | 10k tris |
| Hero character | up to 10–15k tris (20k cap per mesh) | 15–50k tris | 20k tris |
| Building | split into several meshes under 20k each | LODs | — |

These are rules of thumb (**unverified** as official numbers) — measure with Studio's MicroProfiler and render stats.

## Decision guide

| Building | Tooling |
|---|---|
| Stud/blocky Roblox pets and bosses | Blockbench or Blender with a stud workflow; atlas textures |
| Realistic Roblox props | Blender + Substance/ArmorPaint, SurfaceAppearance PBR |
| Low-poly Godot game | Blender → GLB, Kenney/Quaternius as base |
| Voxel game | MagicaVoxel → OBJ → Blender cleanup |
| Animated characters | Blender + Rigify/Auto-Rig Pro; Mixamo for mocap; Roblox Avatar Setup for R15 |
| Web 3D product shot | Blender → GLB → gltf-transform → three.js or `<model-viewer>` |

## Worked example — a five-pet stud set for a Roblox simulator

Goal: five stud-style pets (cat, duck, fox, slime, dragon) for an egg in a simulator, shipped on phones, plus a reusable kit for later eggs.

**1. Licence check before modelling (10 minutes, saves a takedown later)**
- Base shapes: modelled from scratch in Blockbench, so no inherited licence.
- Stud texture: a CC0 noise from ambientCG, used as an overlay. Record `ambientCG — Plastic010 — CC0 — downloaded 2026-11-28` in `assets/LICENCES.md`.
- No Sketchfab, Fab or Creator Store meshes in this set, so no attribution and no "Roblox-only" restriction. If a free Creator Store model is used as reference only (not imported), note that too.
- Decision: since everything is own work or CC0, the set can later be sold as a model pack on the Creator Store (minimum price for models USD 2.99, sellers keep net proceeds after tax and payment fees, per the Creator Store docs checked 2026-11-28).

**2. Model**
- Blockbench, *Generic Model* project, 16 px per block. Each pet ≤ 40 cubes. Body, head, ears/wings, tail, feet as separate groups (they become bones later).
- Paint on a single **256×256 palette atlas**: each colour is a 4×4 px swatch. All five pets share the same atlas, so one texture loads for the whole egg.
- Export → glTF (`.gltf` + `.png`), one file per pet.

**3. Clean up in Blender 5.2 LTS**
- Import all five glTFs into one `.blend`. Add a 1-stud reference cube and an R15 dummy (from the Roblox Blender plugin or a hand-made 5-stud-tall box).
- Scale pets to 2–3 studs tall. *Apply All Transforms*. Origin to bottom-centre (*Set Origin → Origin to 3D Cursor* with cursor at feet).
- Merge by distance, recalculate normals, *Face Orientation* overlay all blue.
- Rig: one armature per pet, bones `Root`, `Body`, `Head`, `Tail`, `LegL`, `LegR` (Roblox reads bone names into `Bone` instances). Parent with *Automatic Weights*, then fix weights so each cube is 100% one bone (blocky pets should not bend).
- Animate idle (bob 0.2 studs, 1.2 s loop) and walk (0.6 s loop) as two actions.
- Triangle check: cat 412, duck 380, fox 520, slime 196, dragon 1,140 — well under the 20k cap and the 1,000–5,000 pet guideline.

**4. Export**
- Run the batch script above, with `bake_anim=True` for the rigged pets. Settings: FBX, Path Mode Copy, Embed Textures, Apply Scalings FBX Unit Scale, Add Leaf Bones off.
- Texture: atlas exported as PNG-8 (indexed, 256 colours) — tiny upload, no compression banding on flat colours.

**5. Import into Studio**
- 3D Importer → each FBX. Check the preview's scale in studs, rig detected, animations listed. Import as Model with `AnimationController`.
- Upload the walk/idle animations through the Animation Editor (they must be owned by the experience owner — group games need group-owned animations).
- Set `MeshPart.RenderFidelity = Automatic`, `CollisionFidelity = Box` (pets don't need precise collision), `CanCollide = false`, `CanQuery = false`, `CanTouch = false`.
- Test on the Studio phone emulator and one real low-end Android device. Watch MicroProfiler for animation cost with 30 pets on screen.

**6. Record**
- `assets/LICENCES.md` line per source, `assets/pets/README.md` with tri counts, bone names and the atlas swatch map, so the next egg reuses the same palette.

## What great looks like (acceptance checklist for a shipped model)

- [ ] **Correct scale and orientation** in the target engine on first import (measured against a reference rig), transforms applied, pivot where it's used (base centre, hinge, grip).
- [ ] **Budget met:** triangles, materials (ideally 1 per prop), texture size and count per the platform table; LODs or Roblox auto-LOD acceptable at distance.
- [ ] **Clean topology:** no non-manifold edges, no flipped normals, no zero-area faces, merged vertices; smoothing via *Smooth by Angle* (Blender 4.1+ replaced Auto Smooth with this modifier/operator) or marked sharp edges.
- [ ] **UVs:** no overlaps unless intentional (mirrored/tiling), consistent texel density across a kit, 2–4 px padding at the export resolution.
- [ ] **Textures:** correct colour space (albedo sRGB, data maps linear/greyscale), OpenGL normals for Roblox/Godot/Unity, sizes powers of two.
- [ ] **Collision designed, not default:** simple boxes/hulls or `-col` meshes; Roblox `CollisionFidelity` set deliberately.
- [ ] **Naming:** `category_name_variant` for meshes, `M_` materials, `T_name_map` textures; bone names match the target rig.
- [ ] **Style matches the kit** (palette, bevel size, proportions) — checked in a real scene at gameplay camera distance.
- [ ] **Licence/provenance logged** for every base mesh, texture and AI output.

## Headless validation in CI (Blender CLI, not run — check before use)

```python
# tools/validate_models.py
# blender --background --factory-startup --python tools/validate_models.py -- assets/models
import bpy, sys, os, json

folder = sys.argv[sys.argv.index("--") + 1]
LIMIT_TRIS, MAX_MATS = 20000, 2
report, failed = [], False

for name in sorted(os.listdir(folder)):
    if not name.lower().endswith((".fbx", ".glb", ".gltf")):
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path = os.path.join(folder, name)
    if name.lower().endswith(".fbx"):
        bpy.ops.import_scene.fbx(filepath=path)
    else:
        bpy.ops.import_scene.gltf(filepath=path)
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh(); me.calc_loop_triangles()
        tris, mats = len(me.loop_triangles), len(ob.material_slots)
        ev.to_mesh_clear()
        unapplied = any(abs(s - 1) > 1e-4 for s in ob.scale)
        ok = tris <= LIMIT_TRIS and mats <= MAX_MATS and not unapplied
        failed |= not ok
        report.append({"file": name, "mesh": ob.name, "tris": tris, "materials": mats, "scale_applied": not unapplied, "ok": ok})

print(json.dumps(report, indent=2))
sys.exit(1 if failed else 0)
```

FBX importers convert units, so imported scale may not be exactly 1 even when the source was applied — tune the check per format, or validate the `.blend` masters instead. Run it in CI on PRs that touch `assets/models/`.

## Godot: export a modular kit with collision hints (Blender Python, not run — check before use)

```python
# Exports each selected object as its own GLB; adds a "-col" copy for simple collision if a "<name>_col" object exists.
import bpy, os
out = bpy.path.abspath("//export_glb"); os.makedirs(out, exist_ok=True)
for ob in [o for o in bpy.context.selected_objects if o.type == "MESH" and not o.name.endswith("_col")]:
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    col = bpy.data.objects.get(f"{ob.name}_col")
    if col:
        col.name = f"{ob.name}-colonly"   # Godot import hint: collision only, no visual mesh
        col.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, f"{ob.name}.glb"), export_format="GLB",
                              use_selection=True, export_apply=True, export_yup=True)
    if col:
        col.name = f"{ob.name}_col"       # restore the name in the .blend
```

In Godot, the `-colonly` suffix turns that node into a `StaticBody3D` with a collision shape on import. For a GridMap kit, build a `MeshLibrary` from a scene of all pieces (Scene → Export As → MeshLibrary) — see [[Tilemaps and Level Design Workflow]].

## Texel density and kit consistency

| Target | Suggested texel density | Why |
|---|---|---|
| Roblox stylised (phones) | ~64–128 px per stud on hero props; palette atlas for most props | Memory; 1024 cap |
| Godot/Unity indie PC, third-person | ~256–512 px per metre | Balanced sharpness and memory |
| Godot/Unity first-person | ~512–1024 px per metre | Close camera |
| Web product view | 1024–2048 texture for the whole hero object | One draw, fast load |

Use TexTools (or Blender's UV editor stats) to set density per object; mismatched density is the most visible "kitbashed" tell after mismatched colour.

## Roblox UGC and avatar items (pointers)

Avatar accessories, layered clothing and bodies have stricter specs than in-game meshes (triangle limits per item type, cages, attachment points, texture sizes, moderation and fees). Follow the Creator Hub specs for the specific item type and the vault's [[UGC Item Creation and Selling]] and [[Avatars, Character Customisation and Layered Clothing]] notes rather than the in-game budgets above.

## Second worked example — a modular dungeon kit for a Godot 4 top-down game

1. **Grid:** 2 m tiles; pieces: floor, wall, wall-corner, wall-door, pillar, stairs, 6 props. Modelled in Blender 5.2 LTS around a 2×2 m grid with snapping.
2. **Style:** chunky bevels (0.05 m), one 512² palette-gradient atlas for every piece, plus a shared 1024² tileable stone material made in Material Maker ([[Texture and VFX Tools]]).
3. **Budgets:** floor 2 tris (+ a detail variant at 120), wall 60–200, props < 800; one material for structure, one for props.
4. **Collision:** hand-made boxes named `<piece>_col` → exported as `-colonly` with the script above.
5. **Export:** GLB per piece; Godot import: generate LODs on for props, off for floors; shadow meshes on.
6. **MeshLibrary → GridMap:** level designers paint rooms; navigation baked from the GridMap collision ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).
7. **Validation:** the headless Blender script runs in CI; Godot's `--headless --import` step in CI catches import errors (**unverified** exact flag usage per 4.x version).
8. **Licences:** all own work + CC0 reference textures; logged in `CREDITS.md`.
9. **Template:** [[Template - Godot 4 Project]]; walkthrough: [[Build a Small Game Start to Finish in Godot]].

## Common AI mistakes with 3D assets

| Mistake | Fix |
|---|---|
| Using Blender 2.8x/3.x API names (e.g. `use_auto_smooth`) in scripts for Blender 4.1+/5.x | Smooth by Angle modifier; check the API for the target version |
| Telling users to upload 4K textures to Roblox | 1024 max; smaller for props |
| Exporting glTF to Roblox and FBX to Godot | FBX for Roblox (full importer), GLB for Godot |
| Ignoring the 20k triangle cap per Roblox mesh | Split or decimate |
| Forgetting `Add Leaf Bones` off | Leaf bones break Roblox rigs |
| AI meshes imported without retopo | Clean-up pipeline above |
| One material per face colour | Palette atlas, one material |
| Animations uploaded under a personal account for a group game | Upload to the group |

## Pitfalls
- **100× scale on import** — set *FBX Unit Scale* or 0.01 and apply scale.
- **Unapplied rotation** → models face sideways. Apply rotation before export.
- **Leaf bones** (`_end` bones) breaking Roblox rigs — untick *Add Leaf Bones*.
- **Flipped normals** look invisible from one side in Roblox (backface culling). Recalculate outside (Shift+N) and check *Face Orientation* overlay.
- **N-gons and non-manifold geometry** from AI tools triangulate badly. Triangulate in Blender to control the result.
- **Huge textures** (4K) on small props kill mobile memory.
- **Missing textures** because Path Mode wasn't *Copy* with *Embed*.
- **Using Blender 5.3 features in a team on 5.2 LTS** — files open but newer features break.
- **DirectX normal maps** from Unreal/Unity presets look "lit from below" in Roblox — export OpenGL or invert the green channel.
- **Uploading 2K or 4K maps expecting sharpness** — Studio downsizes to 1024; detail you painted at 4K is lost and you wasted upload time.
- **One SurfaceAppearance per pet variant** — a recoloured pet with its own texture doubles memory. Recolour with the palette atlas or `MeshPart.Color` on untextured parts instead.
- **Animations owned by the wrong account** — a group game cannot play animations uploaded to your personal account. Upload to the group.

## FAQ

**Is anything I make in Blender covered by the GPL?** No. The Blender Foundation states that what you create (models, renders, textures) is yours and can be sold under any licence. Only Blender's own code and add-ons you redistribute fall under the GPL.

**Can I sell a model I built from a Sketchfab CC BY mesh?** Inside your game, yes, with credit (author, licence, link) in an in-game credits screen or description. Reselling it as a raw asset pack is allowed by CC BY too, but check the store's rules; NC or ND badges rule it out. See [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

**Can I export a Roblox Creator Store model to use in my Godot game?** No. Creator Store assets are licensed for use on Roblox under the Roblox Terms; take them out and you have no licence.

**FBX or glTF for Roblox?** FBX. The docs say `.fbx` gets the full 3D Importer feature set (rigs, animation, cages). glTF/GLB import exists but feature parity is **unverified**; use glTF for Godot and the web.

**What texture size should I upload to Roblox?** 1024×1024 at most, and 256–512 for small props. The spec page mentions 4096 in one place, but uploads are downsized to 1024 in practice.

**Do I need Substance Painter?** Not for stylised Roblox art. Flat palette atlases painted in Blockbench or Blender look better on phones and cost nothing. Buy Substance only for realistic PBR props.

**How many triangles for a pet?** 1,000–5,000 is a comfortable range for a pet that may appear 20–50 times on screen. The hard cap is 20,000 per mesh, but that is a ceiling, not a target.

**Can AI do the rigging?** Roblox Studio's Avatar Setup auto-rigs, skins and cages humanoid meshes. For animals, rigging by hand (or Auto-Rig Pro's quadruped presets) is still faster to get right. Blender MCP can script repetitive steps, but review what it runs.

**Blender 5.2 LTS or 5.3?** 5.2 LTS for teams and long projects (supported to 2028-07); 5.3 only if a specific new feature is needed and everyone upgrades together.

**How do I validate models automatically?** Run Blender headless in CI with a Python script that imports each file and checks triangles, materials and transforms (example above), and fail the build when budgets are exceeded.

**Where do avatar item specs live?** In Roblox's Creator Hub avatar/UGC specifications; they differ from in-game mesh budgets. See [[UGC Item Creation and Selling]].

## Unverified / changes fast
- Roblox texture size limit (docs disagree: 1024² vs 4096²), glTF import parity, normal-map convention, R15 height.
- glTF exporter parameter names in Blender 5.x scripts; Godot `--headless --import` CI usage; texel-density suggestions are rules of thumb.
- Substance Painter, Asset Forge, Maya Indie prices; MagicaVoxel output terms.
- Budget numbers in the cheat sheet are guidelines, not Roblox-published limits (except the 20k tris cap).

## Real-world references
- [[Reference Repos - Roblox and Luau]] — open-source Roblox projects whose asset folders show real naming and import setups.
- [[Official Documentation Directory]] — where the Roblox Creator Docs, Blender manual and Godot/Unity import docs live.
- [[Talks, Courses and Channels Worth Your Time]] — modelling and Blender channels worth following.
- Roblox texture specifications (formats, OpenGL normals, resolution): https://create.roblox.com/docs/art/modeling/texture-specifications
- Roblox export requirements (FBX settings): https://create.roblox.com/docs/art/modeling/export-requirements
- Blender licence FAQ (your output is yours): https://www.blender.org/about/license/
- Roblox Creator Store selling rules (model and plugin price floors): https://create.roblox.com/docs/production/sell-on-creator-store

## Sources
- Re-checked 2026-11-28: Roblox texture specifications page (OpenGL normals only; 4096 vs 1024 contradiction still present; PNG/JPG/TGA/BMP uploads); Creator Store selling page (models min USD 2.99, plugins min USD 4.99, max USD 249.99, 30-day escrow).
- Blender 5.2 LTS: https://www.blender.org/releases/5-2/
- Blender 5.3: https://phoronix.com/news/Blender-5.3-Released , https://80.lv/articles/blender-5-3-has-finally-arrived
- Blockbench: https://www.blockbench.net , https://www.github.com/JannisX11/blockbench
- Roblox Blender plugin: https://create.roblox.com/docs/art/modeling/roblox-blender-plugin , https://devforum.roblox.com/t/reference-roblox-integration-for-blender/2546753
- Roblox export settings: https://create.roblox.com/docs/art/modeling/export-requirements , https://create.roblox.com/docs/en-us/art/accessories/creating-rigid/exporting
- Roblox mesh and texture budgets: https://create.roblox.com/docs/en-us/onboarding/artists , https://create.roblox.com/docs/en-us/art/modeling/texture-specifications.md
- Add-on roundups: https://app.cinevva.com/guides/best-blender-addons-game-developers , https://kitbash3d.com/a/blog/best-plugins-for-blender , https://dev.to/vesper_finch/5-free-blender-addons-for-game-asset-workflows-3bb8 , https://garagefarm.net/blog/best-blender-plugins-and-add-ons
- Godot glTF import, Unity FBX settings, gltf-transform, Material Maker, ArmorPaint, MagicaVoxel: from knowledge, not re-checked 2026-11
- Blender Python API (`export_scene.gltf`, `import_scene.fbx`, evaluated meshes): https://docs.blender.org/api/current/ ; Godot scene import hints (`-col`, `-colonly`): https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/node_type_customization.html (from knowledge, 2026-12)

## Related
- [[Free Game Assets & Licences]] · [[AI Tools for Devs & Artists]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[Performance, Streaming and Mobile]] · [[Performance and Profiling in Engines]] · [[Shaders and VFX Basics]] · [[Texture and VFX Tools]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Roblox Dev Tooling]] · [[Tools & Assets MOC]]
- [[UGC Item Creation and Selling]] · [[Avatars, Character Customisation and Layered Clothing]] · [[Tilemaps and Level Design Workflow]] · [[Template - Godot 4 Project]]
- [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] — animation sources, mocap and retargeting to R15/Godot/Unity (added 2026-12-01)
- [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] · [[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]] · [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] (added 2026-12-01)
