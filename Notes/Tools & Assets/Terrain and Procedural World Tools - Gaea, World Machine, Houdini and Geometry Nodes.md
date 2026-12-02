---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, terrain, heightmap, procedural, gaea, world-machine, houdini, blender, geometry-nodes, unity, godot, unreal, roblox]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Pick and use terrain and procedural world tools (Gaea 2/3, World Machine, Houdini Indie, World Creator, Blender Geometry Nodes, engine terrain systems and real-world DEM sources) with checked prices and revenue caps, heightmap and splat-map formats per engine (Unity 2^n+1 RAW, Unreal landscape sizes, Godot Terrain3D, Roblox heightmap import), a Python heightmap converter, a Unity terrain importer, and licence rules for real elevation data."
use-when: ["making a landscape, island or open-world terrain for Unity, Unreal, Godot or Roblox", "choosing between Gaea, World Machine, Houdini and free tools", "exporting heightmaps and splat/weight maps that import without stair-steps or seams", "using real-world elevation data (USGS, Copernicus, UK LiDAR) in a game", "deciding between hand-made terrain, tool-generated terrain and runtime procedural generation"]
stack: [gaea, world-machine, houdini, blender, python, numpy, unity, csharp, godot, unreal, roblox]
level: intermediate
verified: 2026-12-01
---

# Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes

Terrain tools make the big shapes of a world (mountains, valleys, erosion, rivers) and the masks that drive texturing and scattering. This note is about **offline tools and data**: what to buy or download, how to get their output into an engine without artefacts, and what the licences allow. Runtime algorithms (noise, WFC, dungeon generators written in code) are in [[Procedural Generation Recipes]]; Roblox's Terrain API and lighting in [[Building, Terrain and Lighting Workflow]]; 2D tile levels in [[Tilemaps and Level Design Workflow]].

> [!summary] TL;DR
> - **Default pick: Gaea 2** (QuadSpinner): free Community edition, **Indie US$99 one-time** for individuals/businesses under **US$100k** revenue, **Professional US$199**, **Enterprise US$299**; buying Gaea 2 includes the Gaea 3 upgrade; licence check online every 28 days (prices from QuadSpinner's compare page and summaries, 2026-12-01; billing terms confirm on the order page). **Free alternatives:** Blender **Geometry Nodes** (GPL tool, output yours), engine terrain tools (Unity Terrain Tools, Unreal Landscape + PCG, Godot **Terrain3D** / HTerrain), World Machine Basic (**unverified** current free-tier limits).
> - **Houdini Indie** (about **US$299/year**, **US$100k** revenue cap, max 3 licences per studio, separate from commercial Houdini pipelines) when you need procedural *everything* (roads, rivers, buildings, scattering) and Houdini Engine in Unity/Unreal. Houdini **Apprentice** is free but non-commercial.
> - **Export 16-bit** (PNG16, RAW R16 or EXR/R32), never 8-bit: 8-bit gives visible terraces. Match the engine's grid: **Unity heightmaps are 2^n+1** (513, 1025, 2049, 4097); **Unreal** prefers its listed landscape sizes (for example 1009, 2017, 4033, 8129); Roblox imports a heightmap + colour map in the Terrain Editor.
> - Bring **masks** with the height: slope, flow, erosion deposits, snow, wetness → splat/weight maps for texture layers and scatter rules. A good mask set matters more than a perfect heightmap.
> - **Real-world elevation**: USGS 3DEP (US public domain), Copernicus DEM (free licence with attribution and conditions), UK Environment Agency LiDAR (Open Government Licence). Credit them; don't market a real location's likeness with brands you don't own.

## Use this note when
- You need a landscape for an open-world, survival, racing, flight or exploration game, or an island for a Roblox experience.
- You are deciding whether to buy a terrain tool or stay with free ones.
- Imported terrain shows steps, seams, wrong scale or blurry textures.
- You want a real place as the base of a map.
- Wrong note? Runtime/infinite terrain generation in code → [[Procedural Generation Recipes]]; scanned rocks and props → [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]]; terrain textures and materials → [[Texture and VFX Tools]]; performance of large worlds → [[Performance and Profiling in Engines]] and [[Performance, Streaming and Mobile]].

Part of [[Tools & Assets MOC]].

---

## The tool map

| Tool | Price / licence (2026-12) | Strengths | Limits |
|---|---|---|---|
| **Gaea 2 / Gaea 3** (QuadSpinner) | Community free; Indie US$99 (< US$100k revenue, 1 user, 2 PCs); Professional US$199 (cap reported < US$1M, **unverified**); Enterprise US$299. One-time per summaries; Gaea 3 included with Gaea 2 purchases | Fast node graph, excellent erosion, great masks, 16/32-bit export, Gaea2Houdini (Pro+) | Windows only; 28-day online licence check; Community export limits (**unverified**) |
| **World Machine** | Basic (free, non-commercial, size-limited) / Indie / Professional (**unverified** 2026 prices) | Mature, tiled output for huge worlds, macros | UI dated; Windows |
| **Houdini** (SideFX) | Apprentice free (non-commercial, watermark); **Indie ~US$299/yr or ~US$449/2 yrs**, US$100k cap, ≤ 3 licences per studio; Core/FX for studios | Heightfield tools, procedural roads/rivers/buildings, **Houdini Engine** in Unity/Unreal, PDG batch | Steep learning curve; Indie limits (4K render cap, no mixing with commercial seats) |
| **World Creator** | Paid, subscription/perpetual (**unverified**) | Real-time GPU, painting + procedural, Unity/Unreal bridges | Price/licence check |
| **Instant Terra** (Wysilab) | Paid (**unverified**) | Very large terrains, real-time | Smaller community |
| **Blender Geometry Nodes** | Free (GPL; your output is yours) | Free, scriptable, also scatters rocks/trees, ANT Landscape add-on | Erosion needs add-ons or manual work |
| **Unity Terrain + Terrain Tools package** | Free with Unity | Sculpt, erosion brushes, stamp heightmaps | Unity terrain limits (2^n+1, per-tile) |
| **Unreal Landscape + PCG framework** | Free with UE (royalty rules apply to the game) | World Partition, PCG graphs for scatter, Nanite | UE size conventions |
| **Godot Terrain3D** (plugin) | MIT | Clipmap terrain for Godot 4, import heightmaps, painting | Plugin; check version vs Godot 4.6 |
| **Godot HTerrain** (Zylann) | MIT | Long-standing, simple | Older approach |
| **Roblox Terrain Editor** | Free | Heightmap + colour map import, Generate, sculpt | Voxel resolution (4 studs), memory on phones |

## Real-world elevation data

| Source | Coverage | Resolution | Licence | Notes |
|---|---|---|---|---|
| **USGS 3DEP** | USA | 1 m–30 m (LiDAR in many areas) | US public domain | National Map downloader |
| **Copernicus DEM GLO-30 / GLO-90** | Global | 30 m / 90 m | Free licence with attribution and conditions (**unverified** exact wording) | Good global base |
| **UK Environment Agency LiDAR** (England) | England | Down to 1 m | Open Government Licence v3 | Scotland/Wales have their own portals |
| **SRTM** | Near-global | 30 m | Public domain (NASA) | Older, voids |
| **ALOS AW3D30** | Global | 30 m | Free with registration and attribution (**unverified**) | |
| **OpenTopography** | Aggregator | Varies | Per dataset | Read each dataset's licence |
| **EU national LiDAR** (e.g., Netherlands AHN, Denmark) | Country | 0.5–1 m | Often open (CC0/CC-BY) | Per country |

Rules: keep the dataset's attribution in your credits; real towns and landmarks bring trademark and likeness issues for names and buildings (see the scanning legal table in [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]]); 30 m data needs detail added (erosion, noise) to look good at player scale.

## Decision guide

| If… | Use… |
|---|---|
| Solo/indie, one big landscape, want beautiful erosion fast | Gaea (Community to learn, Indie to ship) |
| Huge tiled worlds (flight sim, 16 km+) | World Machine tiled output or Instant Terra; engine streaming |
| Procedural roads/rivers/towns, many variants, Houdini Engine in editor | Houdini Indie |
| Zero budget | Blender Geometry Nodes + engine sculpt/erosion brushes |
| Godot game | Gaea/Blender → Terrain3D import |
| Roblox experience | Gaea/Blender or real DEM → Studio Heightmap Import, then hand-sculpt; or Terrain API in code ([[Building, Terrain and Lighting Workflow]]) |
| Infinite or per-seed worlds | Runtime generation in code ([[Procedural Generation Recipes]]); tools only for prototypes and masks |
| Real place for a racing or hiking game | Public DEM + tool erosion/detail + hand edits |

## Heightmaps: formats, sizes and scale

| Engine | Expected input | Resolution rule | Height scale |
|---|---|---|---|
| **Unity** | RAW 16-bit (little-endian on Windows, "Windows" byte order) or via script `SetHeights` (floats 0–1) | **2^n + 1** square: 33…4097 | `TerrainData.size.y` = max height in metres |
| **Unreal** | 16-bit PNG or RAW (R16) | Recommended sizes per section layout (e.g., 505, 1009, 2017, 4033, 8129; **check UE docs table**) | Z scale 100 = 512 m range at default; set to your real range |
| **Godot Terrain3D** | EXR/R16/PNG16 import tool | Region-based; any size within regions | Import height scale setting |
| **Roblox** | Heightmap image + optional colour map in Terrain Editor → Import | Image up to a size limit (**unverified**, often 4096) mapped onto a chosen region size in studs | Set height range in studs at import |
| **three.js / web** | 16-bit PNG decoded to a displacement/heightfield | Any; LOD via chunks | Shader displacement scale |

Scale tips:
- Decide **metres per pixel** before generating: 1 m/px for a 2 km walkable map at 2049 px; 2–4 m/px for vehicles.
- Keep the **height range** realistic: a 2 km map with 1,500 m peaks looks like spikes.
- Export the **min/max height** used by the tool into a sidecar JSON so engines can reproduce scale.

### Masks to export alongside the height

| Mask | Drives | From tool |
|---|---|---|
| Slope | Rock vs grass layer, no-tree zones | Gaea `Slope`, WM selectors, Houdini `heightfield_maskbyfeature` |
| Flow / water | Wet soil, rivers, sand, foliage density | Erosion outputs |
| Deposits / sediment | Gravel, scree | Erosion outputs |
| Height bands | Snow line, beach line | Height selector |
| Curvature (convex/concave) | Moss, dirt in creases | Curvature node |
| Paths/roads | Road material, no-scatter | Spline/mask painting |
| Biome IDs | Different scatter sets | Painted or noise |

Pack 4 masks into one RGBA 8-bit texture per layer group (splat map) for Unity/Godot; Unreal uses per-layer weight maps.

## Step by step: tool → engine

1. **Blockout** in the engine first with a grey terrain: playable space, sightlines, routes ([[Game Feel Implementation in Godot, Unity and Unreal]]).
2. **Export** the blockout heightmap as the base input to Gaea/WM/Houdini so the tool refines your layout instead of replacing it.
3. **Build** the graph: base shapes → erosion → features (rivers, terraces) → masks.
4. **Export**: height (16-bit or 32-bit EXR), masks (8-bit PNG), a colour map for preview, and the sidecar JSON with size and height range.
5. **Convert** to the engine's grid (script below) and import.
6. **Texture** with layers driven by masks; tile textures with macro variation to hide repetition.
7. **Scatter** trees/rocks with masks (Unity Terrain details/trees, Unreal PCG, Godot MultiMesh scatter, Houdini Engine).
8. **Play-test and hand-fix**: flatten areas for bases, cut paths, fix unclimbable slopes; keep these edits as a separate layer so re-imports don't erase them (Unreal edit layers; in Unity keep a "manual edits" heightmap and blend).

### Python: convert a 16-bit PNG/EXR heightmap to Unity RAW (2^n+1) plus a sidecar

Not run — check before use. Python 3.12, `pip install numpy pillow imageio` (EXR needs an imageio backend with OpenEXR support).

```python
# heightmap_convert.py - resample to a target grid and write little-endian 16-bit RAW for Unity
# usage: python -I heightmap_convert.py in.png out.raw 2049 --min 0 --max 600
import argparse, json
import numpy as np
from PIL import Image

def load_height(path: str) -> np.ndarray:
    if path.lower().endswith(".exr"):
        import imageio.v3 as iio
        arr = iio.imread(path).astype(np.float64)
        if arr.ndim == 3:
            arr = arr[..., 0]
    else:
        img = Image.open(path)
        if img.mode not in ("I;16", "I;16B", "I", "F"):
            raise SystemExit(f"{path} is {img.mode}; export 16-bit greyscale, not 8-bit")
        arr = np.array(img, dtype=np.float64)
    lo, hi = float(arr.min()), float(arr.max())
    return (arr - lo) / max(hi - lo, 1e-9)            # normalise 0..1

def resample(arr: np.ndarray, size: int) -> np.ndarray:
    # bilinear via PIL on float data keeps smooth slopes (no terraces)
    img = Image.fromarray(arr.astype(np.float32), mode="F")
    return np.array(img.resize((size, size), Image.BILINEAR), dtype=np.float64)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("src"); p.add_argument("dst"); p.add_argument("size", type=int)
    p.add_argument("--min", type=float, default=0.0, help="height in metres at 0")
    p.add_argument("--max", type=float, required=True, help="height in metres at 1")
    p.add_argument("--metres-per-pixel", type=float, default=1.0)
    a = p.parse_args()

    if a.size not in (33, 65, 129, 257, 513, 1025, 2049, 4097):
        raise SystemExit("Unity needs 2^n+1: 513, 1025, 2049 or 4097")

    h = resample(load_height(a.src), a.size)
    h = np.flipud(h)                                    # Unity terrain rows start at the bottom (check your tool)
    u16 = np.clip(np.round(h * 65535), 0, 65535).astype("<u2")
    u16.tofile(a.dst)

    sidecar = {
        "resolution": a.size,
        "heightMinMetres": a.min,
        "heightMaxMetres": a.max,
        "sizeMetres": (a.size - 1) * a.metres_per_pixel,
        "byteOrder": "little",
        "source": a.src,
    }
    with open(a.dst + ".json", "w", encoding="utf-8") as f:
        json.dump(sidecar, f, indent=2)
    print(json.dumps(sidecar))

if __name__ == "__main__":
    main()
```

Whether to flip rows depends on the exporting tool; test with an asymmetric shape (a single peak in one corner) the first time.

### Unity editor importer: heights + splat map

Not run — check before use. Unity 6 (6000.x), editor script in an `Editor` folder; assumes the sidecar JSON and an RGBA splat PNG whose channels map to the first four terrain layers.

```csharp
// TerrainImporter.cs - imports RAW heights and an RGBA splat map into the selected Terrain
using System.IO;
using UnityEditor;
using UnityEngine;

public static class TerrainImporter
{
    [System.Serializable] private class Sidecar { public int resolution; public float heightMinMetres, heightMaxMetres, sizeMetres; }

    [MenuItem("Tools/Terrain/Import RAW + Splat")]
    public static void Import()
    {
        var terrain = Selection.activeGameObject ? Selection.activeGameObject.GetComponent<Terrain>() : null;
        if (!terrain) { EditorUtility.DisplayDialog("Terrain import", "Select a Terrain first.", "OK"); return; }

        var rawPath = EditorUtility.OpenFilePanel("Heightmap RAW (16-bit)", "", "raw");
        if (string.IsNullOrEmpty(rawPath)) return;
        var side = JsonUtility.FromJson<Sidecar>(File.ReadAllText(rawPath + ".json"));
        var data = terrain.terrainData;

        Undo.RegisterCompleteObjectUndo(data, "Import terrain");
        data.heightmapResolution = side.resolution;
        data.size = new Vector3(side.sizeMetres, side.heightMaxMetres - side.heightMinMetres, side.sizeMetres);

        var bytes = File.ReadAllBytes(rawPath);
        int n = side.resolution;
        if (bytes.Length != n * n * 2) { Debug.LogError($"RAW size {bytes.Length} != {n}x{n}x2"); return; }
        var heights = new float[n, n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                int i = (y * n + x) * 2;
                heights[y, x] = (bytes[i] | (bytes[i + 1] << 8)) / 65535f;   // little-endian
            }
        data.SetHeights(0, 0, heights);
        terrain.transform.position = new Vector3(terrain.transform.position.x, side.heightMinMetres, terrain.transform.position.z);

        var splatPath = EditorUtility.OpenFilePanel("Splat map RGBA (optional)", "", "png");
        if (!string.IsNullOrEmpty(splatPath))
        {
            if (data.terrainLayers.Length < 4) { Debug.LogWarning("Add 4 Terrain Layers before importing a splat map."); }
            else
            {
                var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false, linear: true);
                tex.LoadImage(File.ReadAllBytes(splatPath));
                int res = data.alphamapResolution;
                var maps = new float[res, res, data.terrainLayers.Length];
                for (int y = 0; y < res; y++)
                    for (int x = 0; x < res; x++)
                    {
                        var c = tex.GetPixelBilinear((x + 0.5f) / res, (y + 0.5f) / res);
                        float sum = c.r + c.g + c.b + c.a;
                        if (sum < 1e-4f) { maps[y, x, 0] = 1; continue; }        // default to layer 0
                        maps[y, x, 0] = c.r / sum; maps[y, x, 1] = c.g / sum;
                        maps[y, x, 2] = c.b / sum; maps[y, x, 3] = c.a / sum;
                    }
                data.SetAlphamaps(0, 0, maps);
                Object.DestroyImmediate(tex);
            }
        }
        EditorUtility.SetDirty(data);
        Debug.Log($"Imported {n}x{n} heights, size {data.size}");
    }
}
```

Splat weights must sum to 1 per texel; the normalisation above enforces it. For Unity URP/HDRP terrain shaders, more than 4 layers adds passes; keep to 4–8 layers.

### Godot and Unreal notes
- **Godot Terrain3D**: use its Importer tool for height (EXR/R16) and control maps; set vertex spacing to your metres-per-pixel; collision is generated per region. Check the plugin's version against Godot 4.6 before upgrading engines.
- **Unreal**: Landscape mode → Import from File; choose the recommended size the dialog proposes; set Z scale = (max−min) in cm / 512 (from the 16-bit range convention; confirm in UE docs). Use **Edit Layers** so hand sculpting survives re-imports, and **PCG** graphs for scatter using the exported masks as textures.

## Licences and tool caps to log

| Tool | Cap or condition | Where to note it |
|---|---|---|
| Gaea Indie | < US$100k annual gross revenue or capital | Project `TOOLS.md` with purchase date |
| Houdini Indie | < US$100k revenue; ≤ 3 Indie licences; not mixed with commercial Houdini | Same |
| Houdini Apprentice / Gaea Community | Non-commercial or limited; don't ship assets from them commercially unless the terms allow (**unverified** Gaea Community commercial terms) | Same |
| RealityScan (for terrain scans) | < US$1M revenue free | Same |
| DEM datasets | Attribution text per dataset | `CREDITS.md` |

Outputs from these tools are generally yours to ship once you are within the licence tier. Revenue caps are about **you/your company**, measured as each vendor defines (gross revenue, sometimes funding); recheck when you grow.

## What great looks like (acceptance checklist)
- [ ] Terrain built from a playable blockout, not the other way round.
- [ ] Heightmap exported in 16- or 32-bit, at the engine's grid size; no terraces or seams.
- [ ] Sidecar JSON with size and height range checked into the repo; scale verified in engine (a 1.8 m capsule looks right).
- [ ] Masks exported and used for texture layers and scatter.
- [ ] Hand edits preserved across re-imports (edit layers or separate blend map).
- [ ] Texture layers ≤ the platform budget; macro variation hides tiling.
- [ ] Streaming/LOD settings tuned; frame time checked on the lowest target device.
- [ ] Tool licence tiers and DEM attributions recorded.

---

## Worked example: a survival game prototype in Unity 6 with Gaea

Goal: a 4 km × 4 km island with a central mountain, river valleys and beaches; PC and Steam Deck.

1. **Blockout** in Unity: a 2049 terrain at 2 m/px (4,096 m), sculpt rough land/sea and the three valleys players must travel; export it as RAW.
2. **Gaea graph**: import the blockout as a `File` node → `Mountain` blended at 40 % → `Erosion2` (strong, 2 passes) → `Rivers` along the valleys → `Sea` level at 0.08 → masks: `Slope` (rock), `Flow` (wet soil), `Height` (snow > 0.85, beach < 0.1), `Deposits` (gravel).
3. **Export**: height EXR 32-bit 4097 px (resample down later), masks PNG 2048 px, sidecar with 0–620 m range.
4. **Convert**: `python -I heightmap_convert.py height.exr island.raw 2049 --max 620 --metres-per-pixel 2`.
5. **Import** with `TerrainImporter`; four layers: grass, rock, sand, gravel; snow and wet soil as a second terrain material pass only on PC.
6. **Scatter** trees using the inverse of the slope mask × flow mask; rocks on deposits; no trees within 20 m of paths.
7. **Split** into 4 × 4 terrain tiles for streaming (Unity Terrain Tools "Split Terrain"): each tile covers 1,024 m at 2 m/px, so 513 heights per side, and distant tiles can unload.
8. **Performance on Steam Deck**: `heightmapPixelError` 8, `basemapDistance` 300 m, tree billboards from 150 m, detail density 0.5 ([[Performance and Profiling in Engines]]).
9. **Iteration**: re-run Gaea when the layout changes; the manual-edits layer (paths, base flats) is a separate RAW blended in by script after import.
10. **Licence log**: Gaea Indie bought 2026-12-01 under the revenue cap; Unity Personal/Pro tier per Unity's current terms.

## Second worked example: a real-place racing map for a Roblox experience

Goal: a downhill mountain-bike race on a real English hillside, using UK Environment Agency LiDAR (Open Government Licence).

1. **Download** a 1 m DTM tile set for the area; merge in QGIS (free) and crop to 2 km × 2 km.
2. **Simplify** in Gaea or Blender: smooth noise from LiDAR (trees and walls show up in DSM; use **DTM**, not DSM), add light erosion for character, export a 16-bit PNG at 2048 px and a colour map from the masks (grass, rock, mud).
3. **Scale for Roblox**: 2 km ≈ 7,100 studs at the common 0.28 m per stud conversion (**check** your project's conversion; [[3D Modelling & Blender for Roblox]]). That is large for phones; crop to the race corridor (600 m wide) and exaggerate height 1.2× for drama.
4. **Import** in Studio: Terrain Editor → Import, choose the heightmap and colour map, set the region size and height range in studs; the colour map assigns materials by colour (keep to Roblox's terrain material palette colours).
5. **Hand-sculpt** jumps and berms; flatten start and finish; add checkpoints as parts.
6. **Performance**: enable StreamingEnabled; test on a low-end phone; remove water outside the corridor ([[Performance, Streaming and Mobile]]).
7. **Credits**: "Contains public sector information licensed under the Open Government Licence v3.0" plus the dataset name in the experience description and a credits board in the lobby.
8. **Likeness**: real hill and paths are fine; no real business names or logos on signs.

---

## Common AI mistakes

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Exporting 8-bit heightmaps | 256 levels → terraces | 16-bit PNG/RAW or 32-bit EXR |
| Unity terrain at 2048 or 4096 | Needs 2^n+1 | 2049 / 4097 |
| Using DSM LiDAR (with trees/buildings) as terrain | Spiky blobs | Use DTM (bare earth) |
| Generating terrain before deciding playable space | Pretty but unplayable | Blockout first, tool refines |
| Ignoring metres-per-pixel | Wrong scale, giant or tiny hills | Decide scale up front, sidecar JSON |
| One giant terrain tile on mobile | Memory, no streaming | Tiles + streaming |
| Splat weights that don't sum to 1 | Dark or bright patches | Normalise per texel |
| Re-import wipes hand edits | Lost work | Edit layers / separate blend map |
| Shipping assets made in Houdini Apprentice or a non-commercial tier | Licence breach | Commercial tier within its cap |
| Assuming "free DEM" means no attribution | Most require credit | Copy attribution text into credits |

## FAQ
- **Gaea or World Machine?** For a new indie project, Gaea's erosion and masks are faster to get good results; World Machine is strong for huge tiled worlds and long-standing pipelines.
- **Is Houdini worth it for one map?** Rarely. It pays off when you need many procedural variants, roads/rivers/buildings and Houdini Engine tools that designers re-run.
- **Can I make terrain only with Blender?** Yes: ANT Landscape for shapes, Geometry Nodes for displacement and scatter, sculpting for details; erosion is the weak point.
- **What about infinite worlds?** That's runtime generation; see [[Procedural Generation Recipes]]. Offline tools can still produce biome masks or stamps used by the generator.
- **Can I use Google Earth data?** No: Google's terms don't allow extracting 3D/elevation data for games. Use open DEMs.
- **Roblox terrain looks blocky.** Roblox terrain voxels are 4 studs; smooth with the editor, use parts/meshes for sharp rock faces.
- **How big should my map be?** As small as the gameplay allows. Travel time and content density matter more than km².

## Pitfalls
- **Edge seams between tiles**: export tiles with shared edge pixels (tile size 2^n+1 sharing borders), or use the tool's tiled export.
- **Byte order**: Unity RAW "Windows" is little-endian; Mac/big-endian settings flip heights into noise.
- **Gamma on masks**: export masks as linear data, import as non-colour/linear in the engine.
- **Too many terrain layers**: each extra 4 layers adds a pass in many pipelines.
- **Erosion at the wrong scale**: erosion strength tuned for a 1 km map looks wrong when resampled to 8 km. Generate at final scale.
- **Floating trees after re-import**: re-run scatter after height changes.

## Quick reference

| Item | Value |
|---|---|
| Unity heightmap sizes | 33, 65, 129, 257, 513, 1025, 2049, 4097 (2^n+1) |
| Unity RAW | 16-bit, "Windows" (little-endian) byte order |
| Unreal example landscape sizes | 505, 1009, 2017, 4033, 8129 (check the UE table for your section size) |
| Bit depth | 16-bit PNG/RAW minimum; 32-bit float EXR for working files |
| Splat maps | 8-bit RGBA, linear, 4 layers per map, weights sum to 1 |
| Typical walkable scale | 1 m per pixel |
| Typical vehicle scale | 2–4 m per pixel |
| Roblox terrain voxel | 4 studs |
| Gaea tiers (2026-12) | Community free · Indie US$99 (< US$100k) · Professional US$199 · Enterprise US$299 |
| Houdini Indie | ~US$299/yr, < US$100k revenue, ≤ 3 licences per studio |
| Real elevation (free) | USGS 3DEP (US, public domain), Copernicus DEM (global, attribution), UK EA LiDAR (OGL v3) |

### Gaea graph starter (node chain to copy)

| Step | Node(s) | Typical settings |
|---|---|---|
| Base | `File` (blockout) or `Mountain` / `Ridge` / `Canyon` | Scale to the final world size before erosion |
| Shape | `Combine` (blend), `Warp`, `Terrace` (subtle) | Keep the blockout's playable areas |
| Erosion | `Erosion2` (1–2 passes), `Thermal`, `Snowfall` | Strength tuned at final scale |
| Water | `Rivers`, `Sea`, `Lake` | Follow the blockout valleys |
| Masks | `Slope`, `Height`, `Flow`, `Deposits`, `Curvature` | Export each as 8-bit linear PNG |
| Colour (preview) | `SatMap` / `CLUTer` | Only for preview and Roblox colour maps |
| Export | `Export` nodes per output | Height 16/32-bit, masks 8-bit, consistent resolution |

Node names are as used in Gaea 2 (**check** names in Gaea 3). The equivalent chain in World Machine is Generator → Filter (erosion) → Selectors (slope/height/flow) → Output Devices; in Houdini, `heightfield` → `heightfield_noise` → `heightfield_erode` → `heightfield_maskbyfeature` → `heightfield_output`.

## Checklist
- [ ] Playable blockout exported as the tool's base input.
- [ ] Scale (metres per pixel, height range) decided and written to a sidecar.
- [ ] Height exported 16/32-bit at the engine's grid size; masks exported linear.
- [ ] Converter run and spot-checked with an asymmetric test shape.
- [ ] Texture layers and scatter driven by masks; hand edits in a separate layer.
- [ ] Tiles/streaming configured; tested on the lowest target device.
- [ ] Tool tier and DEM attribution recorded in `TOOLS.md` / `CREDITS.md`.

## Unverified / changes fast
- Gaea billing (one-time vs subscription per third-party listings), Professional revenue cap, Community export limits and commercial terms, Gaea 3 status.
- World Machine, World Creator, Instant Terra 2026 prices and tiers.
- Houdini Indie exact 2026 price (US$269 vs US$299 reported) and limits.
- Unreal recommended landscape sizes and Z-scale formula (check the current UE docs table).
- Roblox heightmap import maximum image size and colour-to-material mapping.
- Copernicus and ALOS licence wording.

## Real-world references
- Tools and docs: QuadSpinner Gaea docs, World Machine docs, SideFX Houdini heightfield and Labs tools, Unity Terrain Tools package docs, Unreal Landscape and PCG docs, Terrain3D (GitHub, MIT), Zylann HTerrain (MIT). See [[Official Documentation Directory]] and [[Reference Repos - Godot, Unity and Indie Games]].
- Data: USGS The National Map (3DEP), Copernicus DEM, UK Defra Data Services Platform (EA LiDAR), OpenTopography.
- Algorithms behind erosion and noise: [[Procedural Generation Recipes]], [[Algorithms for Images, Audio and Media]].

## Sources
- quadspinner.com/Compare, /Order and FAQ pages, blog.quadspinner.com (Free/US$99/US$199/US$299 tiers, Indie < US$100k, upgrade by difference, Gaea 3 included; via search summary, 2026-12-01).
- sidefx.com Houdini Indie page and forum (US$100k cap; price reported US$269–299/yr; via search summary, 2026-12-01).
- Unity heightmap 2^n+1 rule, Unreal sizes, DEM licences: from memory, not re-fetched (marked unverified where it matters).

## Related
- [[Tools & Assets MOC]] · [[Procedural Generation Recipes]] · [[Building, Terrain and Lighting Workflow]] · [[Tilemaps and Level Design Workflow]]
- [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] · [[Texture and VFX Tools]] · [[3D Modelling & Blender for Roblox]]
- [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] · [[Performance and Profiling in Engines]] · [[Performance, Streaming and Mobile]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Game Engines & Gamedev MOC]]
