---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [tools, vfx, textures, particles, flipbooks, roblox]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Tools for making game textures and visual effects: EmberGen and Blender for simulated flipbooks, sprite-sheet packers, Material Maker, ArmorPaint, InstaMAT and other Substance alternatives, plus Roblox ParticleEmitter flipbook rules (layouts, 30 fps cap, memory) and the equivalent settings in Godot and Unity, with licences."
use-when: ["making fire, smoke, explosion or magic effects for a Roblox, Godot or Unity game", "turning a simulation or animation into a flipbook sprite sheet", "choosing a free alternative to Substance Painter or Designer", "setting up ParticleEmitter flipbooks in Roblox", "checking whether VFX tools or packs can be used in a paid game"]
stack: [roblox, luau, godot, unity, blender]
level: intermediate
---

# Texture and VFX Tools

The tools that make the *pictures* inside effects and materials: flipbook sprite sheets for fire and smoke, tileable PBR textures, and the particle settings that play them. How shaders and particle systems work in general is in [[Shaders and VFX Basics]]; how to model and UV the meshes is in [[3D Modelling & Blender for Roblox]].

> [!summary] TL;DR
> - **Simulated fire/smoke/explosions → flipbook:** **EmberGen** (JangaFX, real-time, indie ~$300 perpetual or $19.99/month rent-to-own, **unverified** 2026 price) or **Blender** (free; Mantaflow sim → render frames → pack). Both let you ship the output commercially.
> - **Packing frames into a sheet:** **Free Texture Packer** (MIT), **TexturePacker** (paid), or one line of **ffmpeg** / **ImageMagick** `montage`.
> - **Materials without Adobe:** **Material Maker** (free, MIT, node-based like Substance Designer), **ArmorPaint** (cheap paid builds, open source), **InstaMAT** (free for individuals/indies, **unverified** terms), plus CC0 textures from **Poly Haven** and **ambientCG**.
> - **Roblox flipbooks:** `ParticleEmitter.FlipbookLayout` = `Grid2x2` (4 frames), `Grid4x4` (16), `Grid8x8` (64) or `Custom` (`FlipbookSizeX/Y`). **Max 30 fps.** Leave padding between frames. Clients **drop flipbooks when memory is low**, so the effect must still read as a static image.
> - **Licences:** tool output is yours (Blender's GPL doesn't touch renders). Check **EmberGen's indie revenue cap** (under US$1M) and each VFX pack's licence; **never rip effects** from other Roblox games.

## Use this note when
- You need a fire, smoke, magic, hit-spark, portal or explosion effect and want it to look better than a single glow texture.
- You're making tileable textures or PBR materials for props, terrain or `MaterialVariant`s.
- You're setting up flipbooks in Roblox, Godot or Unity and want the right numbers.
- Wrong note? Theory (blend modes, overdraw, shader graphs): [[Shaders and VFX Basics]]. Juice and timing: [[Game Feel and Juice]]. Free asset packs: [[Free Game Assets & Licences]]. AI texture generators: [[AI Tools for Devs & Artists]]. Performance budgets: [[Performance and Profiling in Engines]].

## Simulation and flipbook tools

| Tool | What it makes | Price (2026-11) | Licence for output | Exports | Notes |
|---|---|---|---|---|---|
| **EmberGen** (JangaFX) | Real-time GPU fire, smoke, explosions | Indie: ~$300 perpetual with 12 months of updates, or **$19.99/month**, perpetual after 18 payments (**unverified**, third-party figures); Studio/enterprise higher; free trial | Indie tier for revenue/funding **under US$1M** (**unverified** exact rule); exports usable in shipped games | **Flipbooks** (PNG/TGA/EXR, with normal/emission/motion-vector channels), image sequences, **VDB** volumes | Fastest way to good flipbooks. Has presets for "game" flipbooks at 8×8. Part of JangaFX Elemental Suite (LiquiGen, GeoGen) |
| **Blender** (Mantaflow, Geometry Nodes, EEVEE) | Smoke, fire, liquid, stylised effects, any animated sprite | Free | GPL applies to Blender, **not** your renders | PNG/EXR sequences; pack afterwards | Slower to iterate than EmberGen. Render with transparent film, orthographic camera, EEVEE for speed |
| **Houdini Indie** (SideFX) | Pro sims, procedural FX, Labs "Texture Sheets" | ~$269/year (**unverified**); Apprentice free (non-commercial, watermarked) | Indie: commercial under revenue cap (**unverified**); **Apprentice output can't be used commercially** | Flipbooks via SideFX Labs, VDB | Overkill for most Roblox work |
| **Unity VFX Graph / Unreal Niagara capture** | Bake a real-time effect to a sheet | Free in engine | Yours | PNG sheets via in-engine capture tools | Useful to port an effect between engines |
| **Aseprite** | Hand-drawn pixel/cartoon VFX frames | US$19.99 one-time (Steam price confirmed 2026-12-01); source-available | Yours | Sprite sheets + JSON | Great for stylised Roblox "anime" hits and sparks |
| **Krita** | Hand-painted frames (animation timeline) | Free | GPL program; output yours | PNG sequences | Free alternative to Photoshop for painted FX |

### Sprite-sheet / flipbook packers

| Tool | Price | Licence | Good for |
|---|---|---|---|
| **Free Texture Packer** | Free | MIT | Packing frames into grids or atlases; exports JSON for engines |
| **TexturePacker** (CodeAndWeb) | Paid (~$40/year or perpetual, **unverified**) | Commercial | Atlases with trimming, multiple engine exporters, CLI for builds |
| **ImageMagick `montage`** | Free | Apache-style | Scripted grids in CI |
| **ffmpeg `tile` filter** | Free | LGPL/GPL | Turning a video or sequence into a grid |
| **Godot / Unity built-ins** | Free | — | Sprite Atlas (Unity), AtlasTexture (Godot) for 2D; not for particle flipbooks |

#### Make an 8×8 flipbook from 64 frames
Not run in this pass — check paths before use.
```bash
# Frames named fire_0001.png ... fire_0064.png, each 128x128 with transparency.
# ImageMagick 7: 8 columns x 8 rows, no gaps, transparent background -> 1024x1024 sheet
magick montage fire_*.png -tile 8x8 -geometry 128x128+0+0 -background none fire_8x8.png

# ffmpeg alternative (reads the numbered sequence, outputs one tiled image)
ffmpeg -i fire_%04d.png -vf "tile=8x8" -frames:v 1 fire_8x8.png
```
Leave **2–4 px of transparent padding inside each frame** (render frames slightly smaller than the cell) so mipmaps don't bleed neighbouring frames into each other. Roblox's own docs call this out.

#### Blender: render a flipbook frame sequence with transparency

Not run — check before use.

```python
# Run in Blender's Scripting tab with the effect animated over frames 1..64.
import bpy

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"   # EEVEE engine id in Blender 4.2+/5.x (check yours)
scene.render.film_transparent = True          # alpha background
scene.render.resolution_x = 128               # one cell of an 8x8 sheet at 1024
scene.render.resolution_y = 128
scene.render.resolution_percentage = 100
scene.frame_start, scene.frame_end = 1, 64
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = "//frames/fire_"      # outputs fire_0001.png ...

cam = scene.camera
cam.data.type = "ORTHO"                       # no perspective distortion
cam.data.ortho_scale = 2.2                    # slightly larger than the effect = built-in padding

bpy.ops.render.render(animation=True)
```

Then pack with the `magick montage` line above. Setting `ortho_scale` a little larger than the effect leaves the 2–4 px transparent border Roblox recommends.

## Texture and material tools (Substance alternatives)

| Tool | Type | Price (2026-11) | Licence | Exports | Best for |
|---|---|---|---|---|---|
| **Adobe Substance 3D Painter / Designer** | Industry-standard painting and node materials | Subscription (~$22.99/month Painter per a 2026 blog; Collection higher) or Steam perpetual (**unverified**) | Commercial | All engines, presets incl. Unity/Unreal | If you already pay Adobe or work with studios |
| **Material Maker** | Node-based procedural materials (Designer-like), also paints | **Free** | **MIT** | PNG maps; Godot/Unity/Unreal export | Tileable PBR materials for Roblox `MaterialVariant`s and Godot |
| **ArmorPaint** | Substance Painter-like 3D painting | Paid builds (cheap, ~€16–20, **unverified**); source on GitHub | Source zlib; output yours | PNG maps | Budget PBR painting on meshes |
| **InstaMAT** (Abstract) | Painting + node materials, Substance-like | **Free for individuals and small studios** under a revenue threshold (**unverified**); Pro paid | Commercial | All engines | The closest free full Substance replacement (site unreachable 2026-11-28) |
| **Blender texture paint + bake** | Paint, bake AO/normal/curvature from high poly | Free | GPL program; output yours | PNG | Baking normals for Roblox MeshParts |
| **Materialize** (Bounding Box) | Photo → normal/height/AO maps | Free (**unverified** licence) | — | PNG | Quick maps from a phone photo |
| **Laigter** | Normal maps for 2D sprites | Free | GPL (**unverified**) | PNG | Lit 2D games in Godot/Unity |
| **Poly Haven / ambientCG** | Ready-made textures and HDRIs | Free | **CC0** | PNG/EXR up to 8K | Base materials; downscale to 1024 for Roblox |
| **Roblox Material Generator / Assistant** | AI material from text prompt inside Studio | Free | Roblox terms; platform-bound | `MaterialVariant` | Fast placeholder materials |

Detail on painting for Roblox meshes and SurfaceAppearance: [[3D Modelling & Blender for Roblox]].

## Roblox particle and texture rules

### ParticleEmitter flipbooks (checked 2026-11-28)
| Property | Values / limits |
|---|---|
| `FlipbookLayout` | `None`, `Grid2x2` (4 frames), `Grid4x4` (16), `Grid8x8` (64), `Custom` (uses `FlipbookSizeX` × `FlipbookSizeY`) |
| `FlipbookFramerate` | `NumberRange` (min–max per particle); **max 30 fps** |
| `FlipbookMode` | `Loop`, `OneShot`, `PingPong`, `Random` (**unverified** enum list; names from memory) |
| `FlipbookStartRandom` | Start each particle on a random frame (hides repetition) |
| `FlipbookBlendFrames` | Blend between frames for smoother low-fps playback |
| `FlipbookIncompatible` | Read-only string warning when the texture doesn't fit the layout |
| Texture | `.png` with transparency; Roblox example is **1024×1024 at 8×8** (128 px per frame) with transparent padding |
| Memory | Flipbooks cost memory; **clients turn them off automatically when memory is low** (common on older phones). Reuse textures across effects |

### Other Roblox VFX building blocks
- `ParticleEmitter` with `LightEmission = 1` (additive look) and `LightInfluence = 0` (ignore world light) for glows and magic; grayscale textures with no alpha need `LightEmission = 1` to hide dark areas.
- `Beam` (between two `Attachment`s; textures scroll with `TextureSpeed`) for lasers, slashes and auras.
- `Trail` for sword swings and dash streaks.
- `Highlight` for outlines (limited number visible at once, **unverified** current cap).
- `SurfaceAppearance` (PBR on `MeshPart`) and `MaterialService` + `MaterialVariant` (custom tiling materials with Color/Normal/Metalness/Roughness maps and `StudsPerTile`).
- Image uploads are downscaled to **1024×1024** max (**unverified** current limit); author at 1024 or 512. *Re-checked 2026-11-28: the texture specifications page still states 1024×1024 for texture maps (alongside a contradictory 4096 mention); plan for 1024.*

### Emit-on-demand helper
Common community pattern: tag each emitter in an effect model with an `EmitCount` attribute, clone the model, then burst them all at once. Not run in Studio in this pass — check before use.
```lua
--!strict
-- ReplicatedStorage/VfxPlayer.luau
local Debris = game:GetService("Debris")

local VfxPlayer = {}

function VfxPlayer.play(template: Instance, cf: CFrame, lifetime: number?)
	local fx = template:Clone()
	if fx:IsA("BasePart") then
		fx.Anchored = true
		fx.CanCollide = false
		fx.CanQuery = false
		fx.CFrame = cf
	elseif fx:IsA("Model") then
		fx:PivotTo(cf)
	end
	fx.Parent = workspace

	for _, d in fx:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			local count = d:GetAttribute("EmitCount")
			if typeof(count) == "number" then
				d:Emit(count)
			end
		end
	end

	Debris:AddItem(fx, lifetime or 3)
end

return VfxPlayer
```
Play VFX on the **client** (fire a remote with the position) so the server isn't replicating hundreds of particles; see [[Remotes and Networking Patterns]].

## Godot and Unity equivalents

| Engine | Flipbook setting | Notes |
|---|---|---|
| **Godot 4** | `StandardMaterial3D` → Billboard mode **Particle Billboard**, set **Particles Anim H Frames / V Frames** (e.g. 8/8); in `ParticleProcessMaterial` set **Animation → Speed** and **Offset** (random start) | 2D: `CanvasItemMaterial` with **Particles Animation** on, H/V frames. Prewarm GPU particles at load to avoid a first-use hitch |
| **Unity 6** | Particle System → **Texture Sheet Animation** module: Mode Grid, Tiles X/Y = 8/8, Frame over Time curve, Start Frame random | VFX Graph: **Flipbook Player** block + **Flipbook** UV mode in the output. URP/HDRP particle shaders support flipbook blending |
| **Unreal** | Niagara **SubUV** module (Sub Image Size 8×8) | Mentioned for completeness |

## Licences for VFX packs and tool output

| Source | Licence | Paid game? | Notes |
|---|---|---|---|
| Your EmberGen/Blender/Material Maker output | Yours | Yes | EmberGen: stay within your licence tier's revenue cap |
| **Kenney Particle Pack** | CC0 | Yes | Simple sprites; good base |
| **Poly Haven / ambientCG** textures | CC0 | Yes | Don't claim authorship when re-uploading |
| **Unity Asset Store VFX packs** | Unity EULA | Yes, in your product; usable in other engines per Unity (except Companion-licence items) | Never put the raw textures in a public repo |
| **Fab VFX** | Fab Standard Licence | Yes, as part of a product | Some older Unreal-only items are restricted |
| **itch.io / OpenGameArt VFX** | Per asset | Varies | Check each item (CC BY needs credit) |
| **Roblox Creator Store effects** | Roblox platform terms | On Roblox only | Strip scripts; check the uploader is the original creator |
| Effects copied from another Roblox game | Not yours | **No** | Copyright and Roblox ToS issue; DMCA risk |

Full rules: [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Decision guide

| You want… | Use |
|---|---|
| Realistic fire/smoke flipbooks, fast | **EmberGen** (indie) |
| The same, free | **Blender** Mantaflow → EEVEE → `montage` |
| Cartoon/anime hits for a Roblox simulator | **Aseprite** or **Krita** frames, 4×4 at 512×512, `LightEmission = 1` |
| Tileable PBR material for a Roblox `MaterialVariant` | **Material Maker** or **Poly Haven** texture downscaled to 1024 |
| Paint wear and dirt on a hero prop | **ArmorPaint** or **InstaMAT**; Substance if you already pay |
| Normal maps for a 2D game | **Laigter** |
| A one-off effect today | **Kenney Particle Pack** + a well-tuned emitter |

## Worked example — egg-hatch effect for a Roblox pet simulator

Effect: when an egg opens, a burst of sparkles, a short smoke puff and rarity-coloured light rays; must look fine on low-end phones.

1. **Licence plan.** Sparkle and star sprites: **Kenney Particle Pack** (CC0). Smoke puff: own Blender render (output is yours; GPL doesn't apply to renders). Rays: drawn in Krita (own). No Creator Store effects copied from other games. Log all in `CREDITS.md` (2026-11-28).
2. **Smoke flipbook.** Blender Mantaflow smoke, 16 frames for a 0.5 s puff at 30 fps (`frames ≈ lifetime × fps` → 15, so 16 = **Grid4x4**). Render 128×128 cells with the script above → `magick montage -tile 4x4` → **512×512** sheet (smaller than 1024, saves memory).
3. **Make frame 1 readable** — a soft round puff — because low-memory clients drop flipbooks and show a static image.
4. **Upload** the smoke sheet, Kenney sparkle and the ray texture as the group via Asphalt.
5. **Emitters** (one `Attachment` in an `EggHatchFX` model in ReplicatedStorage):
   - `Sparkles`: Kenney star, `LightEmission = 1`, `LightInfluence = 0`, `EmitCount` attribute 25, lifetime 0.6–1.0, `SpreadAngle` 180.
   - `Puff`: smoke sheet, `FlipbookLayout = Grid4x4`, `FlipbookFramerate = 30`, `FlipbookMode = OneShot`, `EmitCount` 4.
   - `Rays`: one large particle, `Rotation` random, `RotSpeed` 40, colour from the rarity (`#F59E0B` Legendary, `#A855F7` Epic).
6. **Play on the client** with the `VfxPlayer.play` helper when the server's hatch result arrives (never decide rarity on the client).
7. **Test:** Studio device emulator for a low-end phone, MicroProfiler with 10 hatches at once; total unique VFX textures for the hatch = 3.
8. **Credit:** "Particles: Kenney (CC0)" in Credits — not required, done anyway.

## What great looks like (acceptance checklist)

- [ ] **Reads in one frame:** the effect's silhouette and colour say what happened (hit, heal, level-up) even if flipbooks are dropped or the player blinks.
- [ ] **Three-part timing:** anticipation (0–60 ms), impact (peak brightness/scale in the first 100 ms), dissipation (fade over 200–800 ms). Nothing hangs at full opacity.
- [ ] **Colour language is consistent:** one hue family per meaning (damage red/orange, heal green, mana blue, rarity colours fixed across the game) and checked for colour-blind readability (shape and motion also differ, not only hue).
- [ ] **Budget met:** unique VFX textures per effect ≤ 3; particles alive on screen within the platform budget (see table below); no full-screen transparent quads stacked.
- [ ] **Flipbook sheet is clean:** power-of-two size, padding per cell, premultiplied or straight alpha matching the engine, no visible seams when looping.
- [ ] **Materials tile without seams** at the intended texel density; normal maps in the engine's convention (OpenGL Y+ for Roblox/Godot/Unity).
- [ ] **Pooled or auto-cleaned:** no leaked emitters after 100 plays (check instance counts / scene tree).
- [ ] **Accessibility:** a "reduce flashing / reduce effects" option for screen shake, flashes and full-screen effects; no more than three flashes per second (WCAG 2.3.1 is the usual reference).
- [ ] **Licences logged:** every pack and tool tier in `CREDITS.md`.

## Particle and texture budgets (rules of thumb, not engine limits)

| Platform | Live particles on screen | VFX texture size | Notes |
|---|---|---|---|
| Roblox, low-end phone | ~200–500 total | 256–512 sheets | Flipbooks may be dropped; prefer fewer, bigger particles |
| Roblox, PC | ~1,000–2,000 | 512–1024 | Watch `Highlight` count and transparency overdraw |
| Godot/Unity mobile | ~300–1,000 (GPU particles) | 512 | Use additive/opaque where possible; overdraw is the killer, not count |
| Godot/Unity PC/console | 5,000+ GPU | 1024–2048 | VFX Graph/GPUParticles scale well; sorting costs |
| Web (three.js/Pixi) | ~1,000–10,000 sprites with instancing | 512–1024 atlas | One draw call per atlas via instancing |

Measure with the engine profiler (Roblox MicroProfiler, Godot Monitors, Unity Frame Debugger + Profiler) — see [[Performance and Profiling in Engines]].

## Texture channel packing (save memory and samplers)

| Packed map | R | G | B | A | Used by |
|---|---|---|---|---|---|
| **ORM** | Ambient occlusion | Roughness | Metalness | — | glTF, Godot (`ORMMaterial3D`), Unreal |
| **Unity URP Mask Map** (HDRP) / Metallic-Smoothness | Metallic | (AO in HDRP) | (Detail mask) | Smoothness (= 1 − roughness) | Unity |
| **VFX mask** | Shape mask | Noise/erosion | Gradient for colour ramp | Alpha | Custom particle shaders |
| Roblox `SurfaceAppearance` | Separate maps: ColorMap, NormalMap, MetalnessMap, RoughnessMap | — | — | — | Roblox does not take packed ORM |

Pack with ImageMagick (not run — check before use):

```bash
# ORM from three greyscale maps of the same size
magick ao.png roughness.png metallic.png -channel RGB -combine crate_orm.png

# Unity smoothness in alpha: invert roughness and put it in A of the metallic map
magick metallic.png \( roughness.png -negate \) -alpha off -compose CopyOpacity -composite crate_metal_smooth.png
```

## A one-texture "VFX mask" workflow (Godot 4 shader, not run — check before use)

One greyscale-packed texture + a colour gradient gives dozens of effects without new art.

```glsl
// res://vfx/erode_particle.gdshader
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never;

uniform sampler2D mask_tex : hint_default_white, filter_linear_mipmap;
uniform sampler2D color_ramp : source_color, repeat_disable;   // GradientTexture1D
uniform float intensity = 2.0;

void vertex() {
	// Billboard + keep particle colour/alpha from the particle system
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec4 m = texture(mask_tex, UV);
	float life = 1.0 - COLOR.a;                 // drive erosion from particle alpha over lifetime
	float shape = m.r * smoothstep(life, life + 0.15, m.g);
	vec3 col = texture(color_ramp, vec2(m.b, 0.5)).rgb;
	ALBEDO = col * intensity;
	ALPHA = shape;
}
```

- In the `ParticleProcessMaterial`, set **Color Ramp** alpha from 1 → 0 over lifetime; the shader turns that into erosion.
- Unity equivalent: Shader Graph with `Vertex Color.a` driving a Step/Smoothstep on the noise channel ([[Shaders and VFX Basics]]).
- Roblox has no custom shaders; fake erosion with a flipbook of the eroding shape and `Transparency` NumberSequence.

## Roblox: tuning an emitter with NumberSequences (Luau, not run — check before use)

```lua
--!strict
local function makeSparkle(attach: Attachment, textureId: string, color: Color3): ParticleEmitter
	local pe = Instance.new("ParticleEmitter")
	pe.Texture = textureId
	pe.Rate = 0                           -- burst only, via :Emit()
	pe.Lifetime = NumberRange.new(0.4, 0.8)
	pe.Speed = NumberRange.new(8, 14)
	pe.SpreadAngle = Vector2.new(180, 180)
	pe.Drag = 6                           -- fast out, slow settle = punchy
	pe.LightEmission = 1
	pe.LightInfluence = 0
	pe.Color = ColorSequence.new(Color3.new(1, 1, 1), color)
	pe.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0),
		NumberSequenceKeypoint.new(0.1, 0.6),  -- pop in quickly
		NumberSequenceKeypoint.new(1, 0),
	})
	pe.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0),
		NumberSequenceKeypoint.new(0.7, 0.2),
		NumberSequenceKeypoint.new(1, 1),
	})
	pe.Rotation = NumberRange.new(0, 360)
	pe.RotSpeed = NumberRange.new(-180, 180)
	pe:SetAttribute("EmitCount", 20)
	pe.Parent = attach
	return pe
end
```

Building emitters in code makes them diff-able in Git (Rojo) and lets one function produce every rarity variant.

## Unity 6: pooled one-shot VFX (not run — check before use)

```csharp
using UnityEngine;
using UnityEngine.Pool;

public sealed class VfxPool : MonoBehaviour
{
    [SerializeField] ParticleSystem prefab;
    ObjectPool<ParticleSystem> pool;

    void Awake()
    {
        pool = new ObjectPool<ParticleSystem>(
            createFunc: () =>
            {
                var ps = Instantiate(prefab, transform);
                var main = ps.main;
                main.stopAction = ParticleSystemStopAction.Callback;
                ps.gameObject.AddComponent<ReturnToPool>().Init(this, ps);
                return ps;
            },
            actionOnGet: ps => ps.gameObject.SetActive(true),
            actionOnRelease: ps => ps.gameObject.SetActive(false),
            defaultCapacity: 16, maxSize: 64);
    }

    public void Play(Vector3 pos)
    {
        var ps = pool.Get();
        ps.transform.position = pos;
        ps.Play(true);
    }

    public void Release(ParticleSystem ps) => pool.Release(ps);

    sealed class ReturnToPool : MonoBehaviour
    {
        VfxPool owner; ParticleSystem ps;
        public void Init(VfxPool o, ParticleSystem p) { owner = o; ps = p; }
        void OnParticleSystemStopped() => owner.Release(ps);
    }
}
```

## Second worked example — tileable dungeon floor material for a Godot 4 indie game

1. **Look target:** hand-painted stone slabs, 2 m tile, readable from a top-down camera.
2. **Base:** Poly Haven or ambientCG stone (CC0) as a reference, but the final is built in **Material Maker** (MIT, output yours) so the style matches: Voronoi slabs → bevel → edge wear → colour ramp from the game's palette ([[Colour & Palette Tools]]).
3. **Export** 1024² maps: albedo, normal (OpenGL), ORM packed. Check tiling by viewing 3×3 in Material Maker's preview.
4. **Godot import:** albedo sRGB, normal map flagged as normal (Godot detects it on use), ORM as linear; VRAM Compressed, mipmaps on.
5. **Material:** `ORMMaterial3D` with UV1 triplanar off (flat floor), UV scale matched to a 2 m tile; detail texture for close-ups optional.
6. **Variation:** a second albedo variant blended with a vertex-colour or decal mask to break repetition; or a `GridMap` with 3 rotated tile meshes.
7. **Performance:** one material for the whole floor (batching), texture memory 4 MB with VRAM compression.
8. **Credits:** "Reference textures: Poly Haven (CC0)" isn't required (nothing shipped from them) — logged anyway as reference.

## Common AI mistakes with textures and VFX

| Mistake | Fix |
|---|---|
| Recommending 4K/8K textures for Roblox | 1024 cap; 512 or 256 for most props and VFX |
| Using DirectX (Y−) normal maps in Godot/Unity/Roblox | Flip green or export OpenGL |
| Additive blending on bright backgrounds (effect disappears in daylight scenes) | Use alpha blend with a darker core, or both layers |
| Spawning particle effects from the server in Roblox | Client-side via a remote with position/rarity |
| 64-frame flipbooks for 0.3 s effects | `frames ≈ lifetime × fps` |
| Packing ORM for Roblox `SurfaceAppearance` | Roblox wants separate maps |
| Forgetting sRGB vs linear (roughness imported as sRGB) | Colour maps sRGB; data maps linear |
| Screen shake and flashes with no option to reduce | Add a "reduce effects" setting |
| Calling Houdini Apprentice "free for indies" | Apprentice is non-commercial; Indie is the paid commercial tier |

## Pitfalls
- **Frames bleeding into each other** (thin lines at particle edges). Add padding inside each cell; lower mip bias or use smaller layouts.
- **8×8 at 30 fps for a 0.3 s puff.** You'll only see 9 frames. Match frame count to lifetime: `frames ≈ lifetime × fps`.
- **Effect relies entirely on the flipbook.** When Roblox drops flipbooks on low-memory phones, the first frame shows statically. Make frame 1 readable.
- **Too many unique 1024 sheets.** Each costs memory on every client. Reuse one smoke sheet across many effects with different colour/size sequences.
- **Overdraw.** Fifty big transparent smoke particles fill the screen and tank mobile fps. Fewer, larger, well-shaped particles beat many tiny ones ([[Shaders and VFX Basics]]).
- **Server-side emitters.** Replicated from the server they lag and cost bandwidth. Spawn effects on the client.
- **Normal map handedness.** Roblox and Godot expect **OpenGL (Y+)**; Unity also OpenGL; Unreal/DirectX tools export Y−. Flip the green channel if lighting looks inside-out.
- **Houdini Apprentice output in a paid game.** Not allowed. Use Indie or Blender.
- **8K CC0 textures in a Roblox game.** Downscale before upload; Roblox reduces them anyway and you waste time.

## Checklist
- [ ] Flipbook has padding per frame and correct layout (2×2/4×4/8×8/Custom).
- [ ] Framerate ≤ 30 and frames match particle lifetime.
- [ ] Effect still reads with flipbooks off (test on a low-end phone or Studio device emulator).
- [ ] Sheets reused across effects; total unique VFX textures counted.
- [ ] Emitters fired on the client, cleaned up with `Debris` or pooling.
- [ ] Every VFX pack logged in `CREDITS.md` with licence.
- [ ] Tool licence tier (EmberGen indie, Houdini Indie) matches your revenue.

## FAQ

**Can I sell a game with effects rendered in Blender?** Yes. Blender's GPL covers the program, not your renders or simulations.

**Is EmberGen's indie licence OK for my Roblox game?** Yes while you're under its revenue threshold (reported as under US$1M, **unverified**). Recheck the tier when revenue grows.

**Can I use Houdini Apprentice to make flipbooks for a paid game?** No. Apprentice output is non-commercial; use Houdini Indie or Blender.

**What flipbook size for Roblox?** Usually 512×512 at 4×4 or 1024×1024 at 8×8, with padding in each cell; never larger than 1024 since Roblox downsizes.

**Can I reuse an effect from a popular Roblox game?** No. Copying textures or effect setups wholesale is copyright infringement and against Roblox terms.

**Are Kenney particles good enough for a commercial game?** Yes as a base (CC0); tune colour sequences, size curves and emission to make them feel unique.

**Are Quixel Megascans usable outside Unreal now?** Yes. Megascans acquired on Fab are under the **Fab Standard License**, which allows use in any engine or tool; as of 2026-11 the full Megascans library is free again on Fab (with an Epic account), and the updated terms permit AI training on Megascans. Standalone redistribution is still prohibited, and Roblox's 1024 cap means heavy downscaling.

**Should VFX textures be premultiplied alpha?** Use what the engine/shader expects: Unity and Godot particle shaders typically use straight alpha with alpha blending (premultiplied available as a blend mode); additive effects often need no alpha at all (black = transparent). Mismatches cause dark or bright fringes.

**How do I stop a tiled texture from looking repetitive?** Larger tile size with detail texture, two albedo variants blended by a mask, decals, rotated tile meshes, or triplanar with world-space noise.

**Is Substance worth paying for if I only make Roblox games?** Rarely. Stylised Roblox art works with palette atlases, Material Maker and Blender bakes; Substance pays off for realistic PBR at scale.

## Unverified / changes fast
- **EmberGen** current indie prices, rent-to-own terms and revenue cap (official pricing page didn't load; third-party figures conflict: $300 vs $399.99 perpetual).
- **InstaMAT** free-tier threshold (site unreachable 2026-11-28).
- **Houdini Indie**, **TexturePacker**, **Aseprite**, **ArmorPaint** and **Substance** prices.
- Roblox `FlipbookMode` enum names, `Highlight` cap and image upload maximum (from memory).
- Materialize and Laigter licences.
- Particle budget table is rules of thumb; Godot shader billboard snippet and Unity pool snippet not run.
- Megascans "free again" status (news reports of 2026-11-12/13) — confirm on the Fab Megascans page before relying on it.
- EmberGen and InstaMAT terms could not be re-checked 2026-12-01 (search quota exhausted).

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — open games with particle setups to study.
- [[Reference Repos - Roblox and Luau]] — Roblox VFX modules and emitter helpers.
- [[Game HUD References]] — how effects and HUD feedback combine in shipped games.
- [[Talks, Courses and Channels Worth Your Time]] — VFX talks and tutorials.
- Roblox particle emitters guide: https://create.roblox.com/docs/effects/particle-emitters
- Roblox texture specifications: https://create.roblox.com/docs/art/modeling/texture-specifications
- JangaFX pricing: https://jangafx.com/software/pricing
- Kenney Particle Pack: https://kenney.nl/assets/particle-pack

## Sources
- Roblox texture specifications (1024 cap, OpenGL normals), re-checked 2026-11-28: https://create.roblox.com/docs/art/modeling/texture-specifications
- Blender EEVEE engine id and render settings: from knowledge, **unverified** for 5.2/5.3
- Roblox particle emitters guide: https://create.roblox.com/docs/effects/particle-emitters — flipbook layouts, 30 fps cap, padding, low-memory fallback, 1024×1024 8×8 example (checked 2026-11-28)
- Roblox ParticleEmitter reference: https://create.roblox.com/docs/reference/engine/classes/ParticleEmitter — `FlipbookSizeX/Y`, `FlipbookBlendFrames`, `FlipbookIncompatible` (2026-11-28)
- Roblox ParticleFlipbookLayout enum: https://create.roblox.com/docs/reference/engine/enums/ParticleFlipbookLayout — None/Grid2x2/Grid4x4/Grid8x8/Custom (2026-11-28)
- JangaFX pricing (official, Black Friday banner only): https://jangafx.com/software/pricing (2026-11-28)
- EmberGen indie pricing history: https://80.lv/articles/jangafx-reduces-the-price-of-embergen-for-indie-users , https://www.rfp.wiki/design-multimedia/media-entertainment/3d-animation-vfx-software/embergen (2026-11-28, **unverified**)
- Substance alternatives overview: https://all3dp.com/2/best-substance-painter-alternatives/ , https://www.strayspark.studio/blog/substance-painter-alternatives-blender-2026 (2026-11-28)
- Material Maker: https://www.materialmaker.org — free, MIT (from [[3D Modelling & Blender for Roblox]], not re-checked)
- Godot/Unity particle flipbook settings, Houdini, Aseprite, TexturePacker: from knowledge, not re-checked 2026-11
- Megascans free again on Fab, Fab Standard License, AI-training permission, refunds as Epic balance (fetched 2026-12-01): https://digitalproduction.com/2026/11/13/quixel-megascans-free-again , https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time
- WCAG 2.3.1 Three Flashes or Below Threshold: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold
- Godot spatial shader reference: https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/spatial_shader.html ; Unity `ObjectPool`: https://docs.unity3d.com/ScriptReference/Pool.ObjectPool_1.html (from knowledge, 2026-12)

## Related
- [[Shaders and VFX Basics]] · [[Game Feel and Juice]] · [[3D Modelling & Blender for Roblox]] · [[Free Game Assets & Licences]]
- [[Performance and Profiling in Engines]] · [[Performance, Streaming and Mobile]] · [[Remotes and Networking Patterns]]
- [[AI Tools for Devs & Artists]] · [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Tools & Assets MOC]]
- [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]] — pixel art editors, Spine and sprite-sheet export (added 2026-12-01)
- [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] — GPU formats per platform, KTX2/Basis, engine import settings (added 2026-12-01)
