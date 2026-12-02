---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, photogrammetry, 3d-scanning, gaussian-splatting, realityscan, meshroom, polycam, blender, gltf]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Turn real objects and places into game- and web-ready 3D assets: picking a scanner (RealityScan desktop/mobile, Meshroom, COLMAP, Metashape, Polycam, KIRI, Scaniverse) or a Gaussian-splat tool (Postshot, Brush, Nerfstudio, SuperSplat), capture rules, the clean-up pipeline (decimate, retopo, UV, bake, de-light, LODs) with a Blender batch script, budgets for Roblox/Godot/Unity/web, and the legal limits of scanning buildings, art, products and people in the UK, US and EU."
use-when: ["scanning props, rocks, food, products or rooms for a game, app or website", "choosing between photogrammetry, LiDAR phone scans and Gaussian splats", "cleaning a dense scan into a low-poly PBR asset for Roblox, Godot, Unity or three.js", "checking whether a scanned object, building or person can ship in a paid product", "building a product 3D viewer from scans"]
stack: [realityscan, meshroom, colmap, blender, python, gltf-transform, threejs, model-viewer, godot, unity, roblox]
level: intermediate
verified: 2026-12-01
---

# Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats

Scanning gives you realistic rocks, bark, food, props and products faster than modelling them, but a raw scan is not an asset: it has millions of triangles, baked-in lighting and messy UVs. This note covers the tools, the capture rules, the clean-up pipeline that turns a scan into a game-ready or web-ready model, and what you are allowed to scan. Modelling and Roblox export details live in [[3D Modelling & Blender for Roblox]]; texture tools in [[Texture and VFX Tools]]; licences in [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

> [!summary] TL;DR
> - **Default desktop pick: RealityScan 2.x** (Epic, formerly RealityCapture): free for individuals and companies under **US$1M annual gross revenue**, students and educators; above that a paid seat (reported ~US$1,250/year, **unverified**). **Free and open: Meshroom** (AliceVision, MPL-2.0, NVIDIA GPU preferred) and **COLMAP** (BSD). **Phone:** RealityScan mobile, Polycam, KIRI Engine, Scaniverse; plans and commercial terms change often, check before relying on them.
> - **Gaussian splats** (Postshot, Brush, Nerfstudio/gsplat, Polycam/KIRI/Scaniverse exports, viewed with SuperSplat, PlayCanvas, three.js splat renderers, Unity/Unreal plugins) look photoreal for **backgrounds, rooms and showcases**, but are not meshes: no normal collision, limited relighting, big files. Use meshes for anything a player touches.
> - **Capture decides quality:** 60–80 % overlap, even overcast light, fixed exposure and focus, matte non-reflective subjects, a scale reference, 40–200 photos for a prop. No editing fixes a bad capture.
> - **Pipeline:** align → mesh (high) → **decimate/retopo** → **UV** → **bake** normals/AO from high to low → **de-light** albedo → PBR set → **LODs** → glTF/FBX. Budgets: Roblox ≤ 20k triangles per MeshPart and 1024 px textures (see [[3D Modelling & Blender for Roblox]]), web hero ≤ 50–100k triangles with KTX2 textures, game props usually 1–10k.
> - **Legal:** buildings visible from public places are usually fine (UK freedom of panorama covers buildings and public sculptures; US covers buildings only; EU countries differ). **Art, sculptures, branded products and people** need permission or are risky; scans of people need a written release.

## Use this note when
- You want realistic environment props, food or product models without hand modelling.
- You need to choose phone vs camera, photogrammetry vs LiDAR vs splats.
- A scan looks great in the scanner app but kills frame rate or looks wrong (shadows, shine) in the engine.
- You plan to scan a building, statue, shop product or a person and need to know what you may publish.
- Wrong note? Free scanned libraries (Poly Haven, Megascans, ambientCG) are in [[Free Game Assets & Licences]]; textures from photos in [[Texture and VFX Tools]]; character bodies in [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]].

Part of [[Tools & Assets MOC]].

---

## The tool map (checked 2026-12-01 where marked)

### Desktop photogrammetry

| Tool | Licence / price | Strengths | Limits |
|---|---|---|---|
| **RealityScan 2.x** (Epic, ex-RealityCapture) | Free under US$1M revenue, students, educators; paid seat above (checked 2026-12-01 via RealityScan download/licence pages and reviews) | Fast, very high quality, laser + photo fusion, masks, CLI for batch | Windows, NVIDIA CUDA for meshing; output licence-free but read the EULA for redistribution of the app |
| **Meshroom** (AliceVision) | Free, MPL-2.0 | Node graph, scriptable, good quality | Slow; best with NVIDIA CUDA; fewer conveniences |
| **COLMAP** | Free, BSD | Reference SfM/MVS, also the first step for most splat trainers | CLI-heavy; meshing is basic |
| **Agisoft Metashape** | Paid; Standard and Pro editions (**unverified** 2026 prices) | Mature, cross-platform, geospatial | Pro is expensive |
| **3DF Zephyr** | Free tier (photo limit) + paid | Easy wizard | Free tier limits |
| **OpenMVG/OpenMVS** | Open source (MPL/AGPL mix, check) | Building blocks | For pipelines, not artists |

### Phone and tablet

| App | Platforms | Scan types | Pricing note |
|---|---|---|---|
| **RealityScan mobile** | iOS, Android | Photo; processing in cloud | Free (**unverified** export limits) |
| **Polycam** | iOS, Android, web | Photo, LiDAR, 360, splats | Plans changed in 2026 (one review says Pro was dropped for Basic/Business; **unverified**) |
| **KIRI Engine** | iOS, Android, web | Photo, featureless objects, splats | Free basic + Pro (reported ~US$17.99/month, **unverified**) |
| **Scaniverse** (Niantic Spatial) | iOS, Android | LiDAR, splats, on-device | Paid tiers added commercial-use rights (**unverified**) |
| **Apple Object Capture** (macOS `PhotogrammetrySession` API, Reality Composer) | macOS/iOS | Photo | Free API for your own tools |

### Gaussian splatting

| Tool | Role | Licence |
|---|---|---|
| **Postshot** (Jawset) | Desktop trainer with a GUI, Windows | Commercial with free tier (**unverified**) |
| **Brush** | Open-source trainer (Rust/WebGPU), cross-platform | Apache-2.0 (**unverified**) |
| **Nerfstudio / gsplat** | Research-grade training | Apache-2.0 |
| **SuperSplat** (PlayCanvas) | Browser editor: crop, clean, compress | MIT |
| **PlayCanvas engine** | Web runtime with splat support | MIT |
| **three.js splat renderers** (e.g., Spark) | Web runtime | Check each repo |
| **Unity Gaussian Splatting** (Aras Pranckevičius) | Unity viewer | MIT |
| **Unreal plugins** | Several, commercial and free | Check each |

Formats: `.ply` (raw, huge), `.splat`, compressed `.sog`/`.spz` and similar formats from different vendors. The **Khronos glTF extension for Gaussian splats** was under discussion in 2025–2026; check status before standardising (**unverified**).

## Decision guide

| You need… | Use |
|---|---|
| Rocks, logs, stumps, ruins for a game | Camera + RealityScan or Meshroom → clean-up pipeline |
| A quick reference model to model over | Phone scan (Polycam/KIRI/RealityScan mobile) |
| A room or location backdrop for a trailer, web hero or VR showcase | Gaussian splat |
| A product viewer on a website | Photogrammetry on a turntable → low-poly glTF + PBR; splat only for "wow" hero shots |
| Something shiny, glass, chrome, black or featureless | Don't scan; model it, or use cross-polarised capture + scanning spray (tempting, but messy) |
| A person (face, body) | Only with a signed release; consider a character creator instead |
| Roblox props | Photogrammetry → heavy decimation → 1024 px textures; or use Roblox's own tools/Creator Store |
| Terrain/large landscapes | Satellite DEMs or terrain tools ([[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]]) |

## Capture rules

| Rule | Detail |
|---|---|
| Light | Overcast outdoors or soft even light indoors; no hard shadows; never move lights during a set |
| Camera | Manual mode: fixed focus (or focus once and tape the ring), f/8–f/11, ISO as low as possible, shutter fast enough for handheld (≥ 1/125 s) or tripod; shoot RAW if you will colour-correct |
| Overlap | Each point seen in ≥ 3 photos; 60–80 % overlap between neighbours |
| Path | Orbits at 3 heights (low, eye, high) + top-down detail; 15–20° steps |
| Distance | Fill 50–80 % of the frame; move closer for detail passes, don't zoom |
| Background | Turntable: plain non-textured background and masks; static object: walk around it |
| Scale | A ruler or calibrated marker pair in the scene; set scale in the software |
| Colour | Photograph a colour checker once per set for white balance |
| Surfaces | Matte works; shiny, transparent, dark and plain surfaces fail. Cross-polarisation (polariser on lens and light) removes speculars for albedo |
| Count | Small prop 40–120 photos; tree stump 150–300; building facade 300+ |
| Phones | Lock exposure/white balance where the app allows; walk slowly; use LiDAR modes for rooms, photo mode for detail |

## The clean-up pipeline (scan → asset)

```mermaid
flowchart LR
  A[Photos] --> B[Align / SfM]
  B --> C[High mesh 1-20M tris]
  C --> D[Crop + fill holes]
  D --> E[Low mesh: decimate or retopo]
  E --> F[UV unwrap]
  C --> G[Bake: normal, AO, albedo, height]
  F --> G
  G --> H[De-light albedo]
  H --> I[PBR set: albedo, normal, ORM]
  I --> J[LODs + collision]
  J --> K[Export glTF / FBX + compress]
```

| Step | Tools | Target |
|---|---|---|
| Crop/fill | RealityScan, Meshroom, Blender (Fill, Grid Fill), MeshLab | Watertight where it matters; flat base for props that sit on ground |
| Low mesh | Blender Decimate (Collapse), Instant Meshes (free), Quad Remesher (paid add-on), RealityScan Simplify | Silhouette preserved; triangle budget per target |
| UV | Blender Smart UV / manual seams, RizomUV (paid), RealityScan unwrap | 2–4 px padding, few seams in visible areas |
| Bake | Blender Cycles bake (selected-to-active), Marmoset Toolbag (paid), Substance Painter (paid), RealityScan texture reprojection | Normal map (OpenGL vs DirectX per engine), AO, albedo |
| De-light | Agisoft De-Lighter (free), Substance Sampler, manual: divide by AO, flatten shadows with frequency separation | Albedo with no baked shadows or highlights |
| PBR | Roughness from inverted gloss guesses or Sampler; metallic usually 0 for scans | ORM packed texture (see [[Texture and VFX Tools]]) |
| LODs | Blender Decimate copies, `gltf-transform simplify`, engine LOD tools | LOD0 100 %, LOD1 50 %, LOD2 25 %, impostor for far |
| Collision | Simple boxes/convex hulls, never the render mesh | Few convex pieces |
| Compress | `gltf-transform` (Meshopt/Draco, KTX2) | Web/mobile download size |

Engine normal map convention: **Unity expects OpenGL-style (green Y+)**, **Unreal expects DirectX-style (green Y−)**, **Godot and Blender use OpenGL (Y+)**, and **Roblox uses OpenGL (Y+)** per [[3D Modelling & Blender for Roblox]]. Flip the green channel when targeting the other.

### Budgets by target

| Target | Triangles (prop) | Textures | Notes |
|---|---|---|---|
| Roblox MeshPart | ≤ 20,000 per mesh (import limit), aim 1–5k | 1024 px max in practice; SurfaceAppearance for PBR | Many small props → share one texture atlas |
| Mobile game (Unity/Godot) | 500–5k | 512–1024 px, ASTC | Batch/instance repeated rocks |
| PC/console game | 2k–20k + LODs | 2048 px, BC7 albedo/normal BC5 | Nanite (UE5) can take more, but disk size still matters |
| Web hero model | 20k–100k | 1024–2048 px, KTX2 | Size budget 2–8 MB total |
| Web product viewer | 10k–50k | 1024–2048 px | `<model-viewer>` with AR (USDZ for iOS Quick Look) |
| VR | 5k–30k per prop, strict draw calls | 1024–2048 px | Frame rate is king |

Texture compression formats per platform are in [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]].

## Step by step: batch clean-up in Blender (headless)

Not run — check before use. Blender 4.2+/5.x Python API; run as `blender -b -P scan_cleanup.py -- input.obj output.glb 8000`.

```python
# scan_cleanup.py - decimate a scan, recentre, put it on the ground, smart-UV the low mesh,
# bake normals + base colour from high to low, export glTF. Requires Cycles.
import bpy, sys, os, math

argv = sys.argv[sys.argv.index("--") + 1:]
src, dst, target_tris = argv[0], argv[1], int(argv[2])
tex_size = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
ext = os.path.splitext(src)[1].lower()
if ext == ".obj":
    bpy.ops.wm.obj_import(filepath=src)
elif ext in (".glb", ".gltf"):
    bpy.ops.import_scene.gltf(filepath=src)
elif ext == ".ply":
    bpy.ops.wm.ply_import(filepath=src)
else:
    raise SystemExit(f"Unsupported: {ext}")

high = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
high.name = "high"

# Recentre: origin to bottom centre, object at world origin
bpy.context.view_layer.objects.active = high
high.select_set(True)
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
high.location = (0, 0, 0)
bpy.context.view_layer.update()
min_z = min((high.matrix_world @ v.co).z for v in high.data.vertices)
high.location.z -= min_z
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Low copy, decimated to target
low = high.copy(); low.data = high.data.copy(); low.name = "low"
bpy.context.collection.objects.link(low)
tris = sum(len(p.vertices) - 2 for p in high.data.polygons)
ratio = max(0.0005, min(1.0, target_tris / max(tris, 1)))
dec = low.modifiers.new("dec", "DECIMATE"); dec.decimate_type = "COLLAPSE"; dec.ratio = ratio
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = low; low.select_set(True)
bpy.ops.object.modifier_apply(modifier="dec")

# UV unwrap low
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
bpy.ops.object.mode_set(mode="OBJECT")

# Material with image targets for baking
def make_image(name, non_color):
    img = bpy.data.images.new(name, tex_size, tex_size, alpha=False)
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    return img

mat = bpy.data.materials.new("scan_mat"); mat.use_nodes = True
low.data.materials.clear(); low.data.materials.append(mat)
nodes = mat.node_tree.nodes; links = mat.node_tree.links
bsdf = nodes["Principled BSDF"]
albedo_img = make_image("albedo", False); normal_img = make_image("normal", True)
albedo_node = nodes.new("ShaderNodeTexImage"); albedo_node.image = albedo_img
normal_node = nodes.new("ShaderNodeTexImage"); normal_node.image = normal_img

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
bake = scene.render.bake
bake.use_selected_to_active = True
bake.cage_extrusion = 0.02          # tune per scan scale (metres)
bake.margin = 8

bpy.ops.object.select_all(action="DESELECT")
high.select_set(True); low.select_set(True)
bpy.context.view_layer.objects.active = low

# Bake base colour (diffuse colour only, no lighting)
nodes.active = albedo_node
bake.use_pass_direct = False; bake.use_pass_indirect = False; bake.use_pass_color = True
bpy.ops.object.bake(type="DIFFUSE")
# Bake tangent-space normals (OpenGL convention: green +Y)
nodes.active = normal_node
bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")

# Wire baked maps into the material
links.new(albedo_node.outputs["Color"], bsdf.inputs["Base Color"])
nmap = nodes.new("ShaderNodeNormalMap")
links.new(normal_node.outputs["Color"], nmap.inputs["Color"])
links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
bsdf.inputs["Roughness"].default_value = 0.85
bsdf.inputs["Metallic"].default_value = 0.0

# Pack images so the GLB carries them; drop the high mesh
for img in (albedo_img, normal_img):
    img.pack()
bpy.data.objects.remove(high, do_unlink=True)

bpy.ops.object.select_all(action="DESELECT"); low.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", use_selection=True,
                          export_image_format="AUTO", export_apply=True)
print(f"Exported {dst}: ~{target_tris} tris from {tris}")
```

Limits of this script: the high mesh must carry vertex colours or a texture for the colour bake; de-lighting is manual; check the cage distance on thin parts. For hundreds of scans, run it per file in CI the way [[3D Modelling & Blender for Roblox]] runs its headless validator.

### Compress for web and mobile

Not run — check before use.

```bash
# gltf-transform CLI (npm i -g @gltf-transform/cli)
gltf-transform weld scan.glb tmp1.glb
gltf-transform simplify tmp1.glb tmp2.glb --ratio 0.5 --error 0.001     # optional extra LOD
gltf-transform meshopt tmp2.glb tmp3.glb                                 # geometry compression
gltf-transform uastc tmp3.glb tmp4.glb --slots "{normalTexture,occlusionTexture,metallicRoughnessTexture}"
gltf-transform etc1s tmp4.glb scan.web.glb --slots "baseColorTexture"   # KTX2/Basis textures
gltf-transform inspect scan.web.glb
```

UASTC for normals keeps detail; ETC1S for albedo is small. Details in [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]].

### Load in three.js with Meshopt and KTX2

Not run — check before use.

```ts
// load-scan.ts - three.js r17x-style loaders (check current import paths)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export async function loadScan(renderer: THREE.WebGLRenderer, url: string) {
  const ktx2 = new KTX2Loader().setTranscoderPath("/basis/").detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse(o => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      m.castShadow = true; m.receiveShadow = true;
    }
  });
  return gltf.scene;
}
```

## What you may scan and publish

| Subject | UK | US | EU (varies) | Practical rule |
|---|---|---|---|---|
| Building visible from a public place | Allowed (CDPA s.62 freedom of panorama covers buildings) | Allowed for pictorial representations of buildings (17 U.S.C. §120) | Many countries allow; some limit commercial use (historically France, Italy) | OK for games; avoid trademarked landmarks used as branding (logos, distinctive names) |
| Public sculpture / artwork permanently in public | Allowed for sculptures and works of artistic craftsmanship under s.62 | **Not** covered; needs licence | Varies | Avoid in US-targeted products unless public domain |
| Artwork in a museum | Copyright if the artist died < 70 years ago; museum photo rules | Same idea (life + 70 years, or other terms) | Same | Public-domain works are often fine; museum entry terms may forbid commercial photography |
| Branded product (shoe, car, toy) | Trademark and design rights | Trademark and trade dress | Design rights | Don't ship recognisable branded products in a game without a licence |
| Person | Personality/privacy, data protection (biometrics) | Right of publicity (state law) | GDPR biometric data, image rights | Written release covering scan, uses, territories, AI use; adults only |
| Private property interior | Needs owner permission | Same | Same | Get a location release |
| Natural objects (rocks, plants) | Free | Free | Free | Watch protected sites and drone rules |

Not legal advice: for a commercial product built on scans of identifiable places or people, get a release and, for high-value projects, a lawyer's view ([[Legal and Ops for Indie Software]]). Drones: UK CAA, US FAA Part 107, EU EASA rules apply to aerial capture.

Record each scan in `CREDITS.md` or an internal asset log: subject, location, date, photographer, release reference, licence of any third-party input.

## What great looks like (acceptance checklist)
- [ ] Capture set stored (RAW/JPEG + metadata) so the scan can be reprocessed.
- [ ] Scale correct (1 unit = 1 m in Blender/Godot/Unity; Roblox studs converted per [[3D Modelling & Blender for Roblox]]).
- [ ] Triangle count within the target budget; LODs for game assets.
- [ ] Albedo de-lit: no baked shadows or highlights visible under the engine's lighting.
- [ ] Normal map convention matches the engine; no seams visible at normal viewing distance.
- [ ] Simple collision, not the render mesh.
- [ ] Compressed for the target (KTX2 + Meshopt for web; BC/ASTC for games).
- [ ] Release/permission recorded for any identifiable place, product or person.
- [ ] Looks right next to modelled assets (art-direction pass: saturation, roughness, scale).

---

## Worked example: a scanned rock and stump kit for a Godot 4 survival game

Goal: 12 props (6 rocks, 3 stumps, 3 logs) that look real but run on mid-range PCs and Steam Deck.

1. **Capture** on an overcast day: each object 80–150 photos with a mirrorless camera, f/8, ISO 200, 1/200 s, three orbits plus top-down. A colour checker shot per object. A 30 cm ruler in frame.
2. **Process** in RealityScan (free under the revenue threshold): align, set scale from the ruler, mesh at high detail, crop the ground, export the high mesh (~5M triangles) with its texture.
3. **Clean** with `scan_cleanup.py` to 4k triangles for rocks and 6k for stumps; then hand-fix bases flat and seams in Blender.
4. **De-light** albedo in Agisoft De-Lighter; check in Godot under a neutral HDRI that no dark side remains.
5. **Roughness**: rocks 0.8–0.9, wet variants 0.4 via a material parameter rather than a second texture set.
6. **LODs**: 50 % and 15 % versions; Godot 4 auto-LOD can generate them on import (`Mesh > Generate LODs`), check the result.
7. **Collision**: convex hull per rock (`Create Convex Collision Sibling`) or a few boxes; stumps use a cylinder.
8. **Textures**: 2048 for hero rocks, 1024 for small ones; Godot's VRAM compression (BPTC/S3TC on desktop, ASTC/ETC2 on mobile) at import.
9. **Variety**: one scanned rock + rotation, scale ±20 % and a triplanar moss layer in the shader gives dozens of looks.
10. **Instancing**: place with `MultiMeshInstance3D` for scatter, keeping draw calls low ([[Performance and Profiling in Engines]]).
11. **Credits**: "Rocks scanned by the team at <location>, 2026-11" in the internal asset log; no release needed for natural objects (check local park rules).

Result: 12 assets totalling ~45 MB source and ~6 MB of imported textures per variant set.

## Second worked example: a 3D product viewer for a small e-commerce site (web)

Goal: a ceramics shop wants rotating 3D models of 20 mugs and bowls on product pages, with AR on phones.

1. **Turntable capture**: lightbox, two softboxes with polarising film plus a polariser on the lens (cross-polarised for albedo), a second set without the polariser to judge glaze shine. 72 photos per orbit, two orbits plus flipped-object orbit for the base.
2. **Process** in RealityScan with masks; merge the upright and flipped components.
3. **Retopo** to 15–25k triangles (curved glazed surfaces need more), bake normals.
4. **Material**: glaze = low roughness (0.15–0.3) painted from the non-polarised set; clay = 0.8. Don't fake reflections in the albedo.
5. **Compress**: `gltf-transform meshopt` + KTX2 (UASTC normal, ETC1S albedo): ~1.5 MB per product. Generate a USDZ copy for iOS Quick Look (Blender USD export or Reality Converter).
6. **Embed** with Google's `<model-viewer>`:

```html
<!-- Not run — check before use. Pin an exact version from the CDN. -->
<script type="module" src="https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js"></script>
<model-viewer src="/models/mug-speckled.glb" ios-src="/models/mug-speckled.usdz"
  alt="Speckled stoneware mug, 3D view" camera-controls auto-rotate ar ar-modes="webxr scene-viewer quick-look"
  shadow-intensity="0.8" exposure="1" environment-image="neutral" loading="lazy" reveal="interaction"
  style="width:100%;height:420px;background:#f4f1ec">
  <img slot="poster" src="/models/mug-speckled.webp" alt="Speckled stoneware mug">
</model-viewer>
```

7. **Performance**: poster image first, model loads on interaction; check Core Web Vitals ([[Web Performance and Core Web Vitals]]).
8. **Honesty**: colours must match the real glaze; consumer law in the UK/EU/US expects product images not to mislead. Calibrate against the colour checker.
9. **Rights**: the shop owns its products; if a mug design is licensed from an artist, check that the licence covers 3D reproductions.

A Gaussian splat of the shop's studio makes a nice "about us" hero, loaded only on desktop and below the fold.

---

## Common AI mistakes

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Importing the raw 5M-triangle scan into the game | Kills performance and memory | Decimate/retopo + bake |
| Using the scan's colour texture as albedo | It has baked shadows and highlights | De-light, then light in engine |
| Collision from the render mesh | Slow physics, snagging | Simple convex/box collision |
| Treating Gaussian splats as game-ready meshes | No standard collision/relighting; big | Use for backdrops/showcases only |
| Scanning shiny/transparent things and blaming the software | Photogrammetry needs texture and matte surfaces | Model them, or cross-polarise/spray |
| Zooming instead of moving closer | Changes intrinsics; worse alignment | Fixed focal length, move |
| Forgetting scale | Props arrive 100× too big | Scale reference, unit check on import |
| Assuming any public statue may be used in a US product | US freedom of panorama covers buildings only | Check per country; avoid artworks |
| Ignoring revenue thresholds of free tools | Licence breach later | Note the threshold in the project's tool log |
| Shipping 4K textures on mobile/web | Memory and download size | 1024–2048 + GPU compression |

## FAQ
- **Phone LiDAR or photos?** LiDAR is fast for rooms and rough shapes; photo photogrammetry gives far better surface detail. Many apps combine them.
- **Do I need an NVIDIA GPU?** RealityScan and Meshroom mesh fastest with CUDA. COLMAP SfM runs on CPU (slowly). Cloud processing in phone apps avoids it.
- **Can I sell scanned assets on Fab, Unity Asset Store or the Roblox Creator Store?** Yes for your own scans of things you may scan (see the legal table); each store has its own content rules ([[Free Game Assets & Licences]]).
- **Splat or mesh for a VR experience?** Splats for static environments viewed from limited positions; meshes for interaction. Check splat rendering cost on standalone headsets.
- **How do I get rid of the ground under a rock?** Crop in the scanner or Blender, then fill and flatten the base; scan rocks on a turntable or propped on a small stand when possible.
- **Is AI image-to-3D a replacement?** For stylised props and placeholders, sometimes ([[AI Tools for Devs & Artists]]). For "this exact real object", scanning wins.
- **Roblox shows my scan dark/flat.** Use SurfaceAppearance with the normal and roughness maps; check the albedo is de-lit and the texture is ≤ 1024.

## Pitfalls
- **Moving subjects** (leaves in wind, people) ruin alignment. Shoot on still days; mask.
- **Auto white balance** shifts between photos. Lock it.
- **Thin parts** (twigs, handles) bake badly; model them separately.
- **Texel density mismatch** between scanned and modelled assets looks odd; keep a project texel density ([[3D Modelling & Blender for Roblox]] has a table).
- **Huge source folders**: store capture sets outside Git or in LFS/Perforce ([[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]).
- **Splat file sizes**: a raw `.ply` can be hundreds of MB; compress and crop before shipping.

## Quick reference

| Item | Value |
|---|---|
| RealityScan free tier | Individuals/companies < US$1M annual gross revenue, students, educators |
| Open-source photogrammetry | Meshroom (MPL-2.0), COLMAP (BSD) |
| Photos per small prop | 40–120, 60–80 % overlap, 3 orbit heights |
| Camera | Manual, f/8–f/11, low ISO, fixed focus and white balance |
| Normal map convention | Unity/Godot/Blender/Roblox OpenGL (Y+), Unreal DirectX (Y−) |
| Web compression | `gltf-transform meshopt` + KTX2 (ETC1S albedo, UASTC normals) |
| Splat editor | SuperSplat (browser, MIT) |
| Legal shorthand | Buildings from public places usually OK; art/products/people need permission |

## Checklist
- [ ] Subject cleared (legal table) and release stored if needed.
- [ ] Capture set archived with a colour chart and scale reference.
- [ ] High mesh cleaned, low mesh within budget, UVs padded.
- [ ] Normal/AO/albedo baked; albedo de-lit.
- [ ] LODs and simple collision created.
- [ ] Compressed for target platform; tested in engine under neutral lighting.
- [ ] Credits and tool-tier notes recorded.

## Unverified / changes fast
- RealityScan paid seat price above the threshold; RealityScan mobile export limits.
- Polycam plan line-up (reports conflict in 2026), KIRI Engine and Scaniverse prices and commercial-use terms.
- Metashape 2026 prices; Postshot pricing; Brush licence; glTF Gaussian splat extension status.
- Roblox MeshPart triangle limit (20,000 widely cited) and texture size limits (vault plans for 1024).
- `<model-viewer>` current major version (pin a real one).

## Real-world references
- Free scanned libraries to learn from: Poly Haven (CC0), Megascans (free again 2026-11, per [[Free Game Assets & Licences]]), ambientCG.
- Open-source code: COLMAP, AliceVision/Meshroom, Nerfstudio, gsplat, SuperSplat, Unity Gaussian Splatting, gltf-transform. Check licences; see [[Reference Repos - Godot, Unity and Indie Games]].
- Docs: RealityScan help and licence page, Blender manual (Bake, Decimate), Khronos glTF and KTX docs, `<model-viewer>` docs. See [[Official Documentation Directory]].
- Copyright: UK CDPA 1988 s.62; US 17 U.S.C. §120(a); EU InfoSoc Directive art. 5(3)(h) (optional exception, member states differ).

## Sources
- realityscan.com download/licence pages and cgchannel/cdm.link coverage (free under US$1M revenue, students and educators; 2.0 release; via search summary, 2026-12-01).
- unrealengine.com pricing blog (Unreal subscriptions no longer include Twinmotion and RealityScan from 2026-05-27; via search summary, 2026-12-01).
- poly.cam/pricing, skyebrowse.com Polycam vs Scaniverse (2026-07), thefuture3d.com splat tools comparison (2026) (plan changes and KIRI pricing; conflicting, via search summary, 2026-12-01).
- Freedom of panorama statutes: from memory, not re-fetched.

## Related
- [[Tools & Assets MOC]] · [[3D Modelling & Blender for Roblox]] · [[Texture and VFX Tools]] · [[Free Game Assets & Licences]]
- [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] · [[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]]
- [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] · [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]
