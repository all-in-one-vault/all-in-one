---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, pixel-art, sprites, 2d-animation, aseprite, spine, sprite-sheets]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Picking and using 2D sprite tools (Aseprite, Pixelorama, LibreSprite, Piskel, Krita, Spine, DragonBones, engine 2D rigs), with checked prices and licences, an export pipeline from .aseprite files into Godot, Unity, Phaser, web and Roblox, pixel-perfect rendering rules and sprite-sheet budgets."
use-when: ["choosing a pixel art or 2D sprite editor for a game or app", "exporting Aseprite animations into Godot, Unity, Phaser or Roblox", "deciding between frame-by-frame and skeletal 2D animation (Spine, Godot Skeleton2D, Unity 2D Animation)", "checking whether a 2D tool's licence or revenue cap allows a paid game", "fixing blurry, jittery or bleeding pixel art in an engine"]
stack: [aseprite, pixelorama, spine, godot, unity, phaser, roblox, luau, gdscript, csharp, typescript]
level: intermediate
verified: 2026-12-01
---

# Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets

The tools that make 2D characters, items, tiles, UI sprites and small effects, and the exact export settings that get them into an engine without blur, seams or wasted memory. How engines *play* 2D animation (AnimationTree, state machines, blend trees) is in [[Animation in Engines]]; tilemap editors (Tiled, LDtk) and level layout are in [[Tilemaps and Level Design Workflow]]; flipbook VFX are in [[Texture and VFX Tools]].

> [!summary] TL;DR
> - **Default pick for pixel art: Aseprite** (US$19.99 on Steam, checked 2026-12-01; source-available EULA, so you can compile it for yourself but not redistribute it). **Free picks:** **Pixelorama** (MIT, Godot-based, active 2026-11-30), **LibreSprite** (GPL-2.0 fork of the last GPL Aseprite), **Piskel** (Apache-2.0, browser). Art you make with any of them is yours to sell.
> - **Skeletal 2D:** **Spine** (Essential list $99, Professional list $449, both shown discounted to $69/$379 on 2026-12-01; **Enterprise required above US$500,000 revenue or funding**; the runtimes need a valid Editor licence to integrate into new products). Free alternatives: **Godot `Skeleton2D`**, **Unity 2D Animation**, **Rive** for UI/app motion. **DragonBones** is MIT but its JS runtime last changed 2025-05; treat it as legacy.
> - **Pipeline:** keep `.aseprite` sources in the repo (Git LFS if large), export with the **Aseprite CLI** (`--sheet --data --format json-array --split-tags`), and let the engine importer build clips: **Unity Aseprite Importer** package, **Godot Aseprite Wizard** (MIT, active 2026-11-11), **Phaser `createFromAseprite`**.
> - **Pixel-perfect rules:** nearest-neighbour filtering, no mipmaps, integer scaling, 1–2 px extrusion/padding in sheets, snap camera to whole pixels, keep one pixel density (PPU) across the whole game.
> - **Licences:** tool output is yours; check the **asset pack** licence (many itch.io packs ban resale of the sprites or use in NFT/AI training) and log it in `CREDITS.md` per [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Use this note when
- You are starting a 2D game, a pixel-art Roblox UI, a browser game, a Discord bot with animated sprites, or an app mascot and need to pick the editor.
- You have `.aseprite`/`.png` frames and need them playing correctly in Godot, Unity, Phaser, a web page or Roblox.
- Sprites look blurry, shimmer when the camera moves, or show lines from neighbouring frames.
- You are weighing frame-by-frame against skeletal (bones) animation for a character with many moves.

Read something else when:
- 3D characters, mocap and retargeting → [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]].
- State machines, blend trees, animation events in engines → [[Animation in Engines]]. Roblox UI tweens and VFX → [[Animation and VFX in Roblox]].
- Free sprite packs (Kenney, OpenGameArt, itch.io) → [[Free Game Assets & Licences]].
- Getting any asset into a build (formats, folder layout, import presets) → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].
- AI image generators for sprites → [[AI Tools for Devs & Artists]] and [[Image Generation for App Assets and User Features]].

## The tool map (checked 2026-12-01)

### Pixel art and frame-by-frame editors

| Tool | Price | Licence of the tool | Platforms | Best at | Watch out |
|---|---|---|---|---|---|
| **Aseprite** (Igara Studio) | **US$19.99** one-time (Steam price API, 2026-12-01); also sold direct via Paddle and itch.io | Proprietary EULA, source on GitHub. EULA section 2(g): you may compile and modify the source "for your own personal purpose" only; you may not distribute copies | Windows, macOS, Linux | Layers, tags, onion skin, tilemap layers, palettes, slices (9-slice data), Lua scripting, **CLI batch export** | Don't ship or share self-compiled builds; don't put the binary in a team repo |
| **Pixelorama** (Orama Interactive) | Free | **MIT** (repo `Orama-Interactive/Pixelorama`, last commit 2026-11-30) | Windows, macOS, Linux, web | Free Aseprite-like editor built on Godot: layers, animation tags, tilemaps, 3D layers, extensions | Feature parity with Aseprite varies; check its `.pxo` export and sheet layout before committing a team to it |
| **LibreSprite** | Free | **GPL-2.0** (fork of the last GPL Aseprite commit; last commit 2026-11-21) | Windows, macOS, Linux | Classic Aseprite workflow for people who need a FOSS licence | Old Aseprite feature set; no tilemap layers or newer features |
| **Piskel** | Free | **Apache-2.0** (`piskelapp/piskel`, last commit 2026-11-29) | Browser, desktop builds | Quick sprites and GIFs, teaching | Limited layers and palette tools; not for big projects |
| **Krita** | Free | GPL-3.0 | Windows, macOS, Linux, Android tablets | Painted (non-pixel) 2D sprites, animation timeline, brushes | Export frame sequences, then pack; not pixel-grid focused |
| **Photopea / GIMP** | Free (Photopea ads or premium) | Proprietary / GPL | Web / desktop | Quick edits, PSD compatibility | No animation tags; use only for touch-ups |
| **Lospec Pixel Editor** | Free | Open source (check repo) | Browser | Palette-locked doodles, palettes from the Lospec list | Small feature set |

**Pick:** Aseprite for anyone serious about pixel art (cheap, best export and scripting). Pixelorama when the budget is zero or an open-source licence matters. Krita for painted art. Everything else is for quick jobs.

### Skeletal (bone) 2D animation

| Tool | Price (2026-12-01) | Runtime licence | Engines | Best at | Watch out |
|---|---|---|---|---|---|
| **Spine** (Esoteric Software) | Essential list **$99** (shown at $69), Professional list **$449** (shown at $379), Enterprise **$2,499 base + $379/user**, valid 1 year | Spine Runtimes Licence (updated 2025-04-05): integrating runtimes into a product needs a valid Spine Editor licence; existing products can keep shipping after it lapses, new products can't | spine-unity, spine-godot, spine-ts (web, Phaser, PixiJS), C/C++, many more | Mesh deformation (Professional only), skins, IK, physics constraints, many characters sharing one rig | Essential has **no meshes**. Over **US$500,000** revenue or funding needs Enterprise. Each named person needs a licence |
| **Godot `Skeleton2D` + `Bone2D` + `Polygon2D`** | Free | MIT (engine) | Godot only | Cut-out characters without a third-party tool | 2D IK modifications have long been marked experimental (**unverified** in Godot 4.6/4.7) |
| **Unity 2D Animation** (`com.unity.2d.animation`) + **PSD Importer** | Free with Unity | Unity Companion Licence | Unity only | Rig straight from layered PSD/PSB, Sprite Skin, Sprite Library for swaps | Ties art to Unity; check package versions per Unity 6.x LTS |
| **Rive** | Free tier + paid plans (see [[Design & Prototyping Tools]]) | Runtimes MIT | Web, iOS, Android, Flutter, Unity, Unreal (check), Defold | Interactive UI and app mascots with state machines | Not a sprite-sheet tool; output is a `.riv` runtime file |
| **DragonBones** | Free | MIT (`DragonBones/DragonBonesJS`, last commit 2025-05-24) | Old Egret/Cocos/Pixi runtimes | Legacy projects | The editor (DragonBones Pro) is effectively unmaintained; don't start new work on it |
| **Live2D Cubism** | Free and PRO tiers; small-business and enterprise rules depend on revenue (**unverified** thresholds) | SDK licence with revenue tiers (**unverified**) | Unity, native, web | VTuber avatars, visual-novel portraits | Read the SDK release licence before shipping a commercial game |
| **Spriter Pro** (BrashMonkey) | Paid (**unverified** current price) | Spriter runtimes vary | Various | Old cut-out pipelines | Little activity; prefer Spine or engine-native |

### Helpers

| Helper | What it does | Licence / price |
|---|---|---|
| **Godot Aseprite Wizard** (`viniciusgerevini/godot-aseprite-wizard`) | Imports `.aseprite` files into `SpriteFrames`, `AnimationPlayer` tracks or `AnimatedSprite2D`; re-imports on save | MIT (from repo, last commit 2026-11-11) |
| **Unity Aseprite Importer** (`com.unity.2d.aseprite`) | Unity package that imports `.ase/.aseprite` directly: layers to sprites, tags to clips, auto-generated Animator | Unity package (Unity Companion Licence) |
| **Free Texture Packer** (`odrick/free-tex-packer`, last commit 2026-11-24) | Packs loose PNGs into atlases with JSON for Phaser, Pixi, Godot, Unity and more | MIT (from project; LICENSE file name not confirmed) |
| **TexturePacker** (CodeAndWeb) | Pro packer with polygon packing and many export formats | Paid (**unverified** 2026 price) |
| **Lospec palette list** (lospec.com/palette-list) | Curated limited palettes (PICO-8, Endesga 32, Resurrect 64…) with downloads in `.gpl`, `.hex`, `.png` | Free; palettes are just colour lists, credit the author anyway |
| **Aseprite Lua scripts** | Batch rename, export per layer, palette swaps | Your scripts; community scripts carry their own licence |

## Decision guide

| If… | Then… |
|---|---|
| Pixel art, one artist, any engine | Aseprite. Export with the CLI (below) |
| Pixel art, zero budget or need open source | Pixelorama (MIT) or LibreSprite (GPL-2.0; the tool's GPL doesn't affect your art) |
| Painted 2D characters with 4–8 animations | Krita frames → pack to an atlas, or rig in Godot/Unity |
| Large characters with 20+ animations, many skins | Spine Professional (meshes) or engine-native skeletal; frame-by-frame costs explode |
| Interactive app mascot, onboarding animation, button states | Rive (see [[Motion and Micro-interactions]]) |
| Roblox UI sprite animation (coin spin, loading icon) | Aseprite sheet ≤ 1024×1024 → `ImageRectOffset` stepping (code below); for 3D effects use ParticleEmitter flipbooks ([[Texture and VFX Tools]]) |
| Browser game | Aseprite JSON → Phaser `createFromAseprite`, or Free Texture Packer → PixiJS/Phaser atlas |
| Team of 3+ artists | Aseprite (one licence each) + a shared palette file + `.aseprite` in Git LFS ([[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]) |
| Need VTuber-style face rigging | Live2D Cubism; read its SDK licence first |

### Frame-by-frame vs skeletal

| Question | Frame-by-frame | Skeletal |
|---|---|---|
| Character size on screen | Small (16–64 px): reads best | Large (128 px+): saves huge art time |
| Number of animations × directions | Low (≤ 30 total frames sets) | High |
| Style | Crisp pixel art, anime smears, squash | Smooth tweens; can look "puppety" without care |
| Equipment swaps | Redraw every frame (or layered sheets) | Swap attachments/skins |
| Memory | Grows with frames | One texture + bone data |
| Tools | Aseprite, Pixelorama | Spine, Godot Skeleton2D, Unity 2D Animation |

## Pixel art specs that keep a game consistent

| Decision | Common values | Rule |
|---|---|---|
| Base resolution (virtual screen) | 320×180, 384×216, 480×270, 640×360 (all scale to 1080p by integers 6, 5, 4, 3) | Pick one early; never mix pixel densities on one screen |
| Character height | 16, 24, 32, 48 px | Smaller = faster to animate, harder to read emotions |
| Tile size | 8, 16, 32 px | Tiles and characters share the same pixel grid |
| Pixels per unit (Unity) | Equals tile size (e.g. 16 PPU) | Set the same PPU on every sprite import |
| Frame rate of animations | 8–12 fps for walk/idle, 12–24 fps for attacks | Hold key poses longer than in-betweens |
| Palette | 16–64 colours | Store `.gpl`/`.hex` in the repo; recolour via palette swap shaders, not redraws |
| Sprite-sheet size | ≤ 2048×2048 desktop/mobile, **≤ 1024×1024 Roblox** | Pack per character or per scene, not one giant atlas |
| Padding / extrusion | 1–2 px extrude, 2 px shape padding | Stops neighbouring frames bleeding under filtering or rounding |

## Step by step: Aseprite → any engine

### 1. File conventions
- One `.aseprite` file per character or prop; animation **tags** named in `snake_case` that match code (`idle`, `run`, `attack_1`, `hurt`, `die`).
- Tag direction (forward, ping-pong, reverse) and per-frame durations set in Aseprite, not in code.
- Layers named `body`, `outline`, `fx`; hidden helper layers start with `_` and are skipped on export.
- Slices for 9-slice UI frames (Aseprite stores the centre rectangle in the JSON).

### 2. Batch export with the CLI

Not run — check before use. Flags are from the Aseprite CLI docs as known up to 2026; confirm with `aseprite --help` on your version.

```bash
#!/usr/bin/env bash
# export_sprites.sh — export every .aseprite under art/ to build/sprites/<name>.png + .json
# Requires Aseprite on PATH (Steam installs: add the install folder to PATH).
set -euo pipefail
SRC="art"
OUT="build/sprites"
mkdir -p "$OUT"

find "$SRC" -name '*.aseprite' | while read -r file; do
  name="$(basename "$file" .aseprite)"
  aseprite -b "$file" \
    --ignore-layer "_guide" \
    --sheet "$OUT/$name.png" \
    --data "$OUT/$name.json" \
    --format json-array \
    --sheet-type packed \
    --list-tags --list-slices \
    --trim --extrude \
    --shape-padding 2 --border-padding 2 \
    --filename-format '{title}_{tag}_{tagframe}'
  echo "exported $name"
done
```

Windows PowerShell equivalent (not run — check before use):

```powershell
# export_sprites.ps1
$aseprite = "C:\Program Files (x86)\Steam\steamapps\common\Aseprite\Aseprite.exe"
$out = "build\sprites"; New-Item -ItemType Directory -Force $out | Out-Null
Get-ChildItem art -Recurse -Filter *.aseprite | ForEach-Object {
  $n = $_.BaseName
  & $aseprite -b $_.FullName --sheet "$out\$n.png" --data "$out\$n.json" `
    --format json-array --sheet-type packed --list-tags --list-slices `
    --trim --extrude --shape-padding 2 --border-padding 2
}
```

Notes:
- `--trim` saves space but changes frame sizes; engines must use the `spriteSourceSize` offsets in the JSON (Phaser and Free Texture Packer formats do). If your importer ignores offsets, drop `--trim`.
- `--split-tags` writes one sheet per tag; useful for Roblox where each sheet must stay ≤ 1024².
- Add the script to CI so artists only commit `.aseprite` sources; generated PNG/JSON can live in `build/` (ignored) or be committed for engines that can't run Aseprite in CI.

### 3. Godot 4

Option A: install **Aseprite Wizard** from the Asset Library, point it at the Aseprite executable, and import `.aseprite` directly into `SpriteFrames`. Option B: build `SpriteFrames` from the exported JSON at edit time.

Not run — check before use (Godot 4.4+ GDScript, `@tool` editor script):

```gdscript
@tool
extends EditorScript
# Builds res://sprites/<name>.tres (SpriteFrames) from an Aseprite json-array export.
const SRC_DIR := "res://build/sprites/"

func _run() -> void:
	var dir := DirAccess.open(SRC_DIR)
	for f in dir.get_files():
		if f.ends_with(".json"):
			_build(f.get_basename())

func _build(name: String) -> void:
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SRC_DIR + name + ".json"))
	var tex: Texture2D = load(SRC_DIR + name + ".png")
	var frames := SpriteFrames.new()
	frames.remove_animation("default")
	var all_frames: Array = data["frames"]
	for tag in data["meta"]["frameTags"]:
		var anim: String = tag["name"]
		frames.add_animation(anim)
		frames.set_animation_loop(anim, not anim.begins_with("die"))
		frames.set_animation_speed(anim, 10.0)  # base fps; durations below scale it
		for i in range(int(tag["from"]), int(tag["to"]) + 1):
			var fr: Dictionary = all_frames[i]
			var r: Dictionary = fr["frame"]
			var atlas := AtlasTexture.new()
			atlas.atlas = tex
			atlas.region = Rect2(r["x"], r["y"], r["w"], r["h"])
			atlas.filter_clip = true  # no bleeding from neighbours
			# relative duration: Aseprite ms / (1000 / fps)
			frames.add_frame(anim, atlas, float(fr["duration"]) / 100.0)
	ResourceSaver.save(frames, "res://sprites/%s.tres" % name)
	print("built ", name)
```

Project settings for pixel art in Godot 4:
- `rendering/textures/canvas_textures/default_texture_filter = Nearest`.
- `display/window/stretch/mode = viewport` (true pixel-perfect) or `canvas_items` (smooth UI), `stretch/scale_mode = integer` (Godot 4.2+).
- `rendering/2d/snap/snap_2d_transforms_to_pixel = true` and `snap_2d_vertices_to_pixel = true` to stop shimmer.
- If `--trim` is used, apply the `spriteSourceSize` offset via `AtlasTexture.margin` — or export without trim.

### 4. Unity 6

- Install **2D Aseprite Importer** (`com.unity.2d.aseprite`) from Package Manager; drop `.aseprite` into `Assets/`. Import mode **Animated Sprite** creates sprites, clips per tag and an Animator Controller.
- Import settings for every pixel sprite (or one preset applied by an `AssetPostprocessor`, see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]): **Pixels Per Unit** = tile size, **Filter Mode** = Point, **Compression** = None (or high-quality for big atlases), **Generate Mip Maps** off.
- Add **Pixel Perfect Camera** (URP 2D) with Reference Resolution = your base resolution and Assets PPU = tile size. Turn on *Crop Frame* for strict integer scaling.
- Sprite Atlas v2 for UI sprites: **Padding** 4, **Tight Packing** off for UI with 9-slices.

Not run — check before use (Unity 6, C#): enforce settings on import.

```csharp
// Assets/Editor/PixelSpriteImport.cs
using UnityEditor;
using UnityEngine;

public sealed class PixelSpriteImport : AssetPostprocessor
{
    const int PPU = 16;

    void OnPreprocessTexture()
    {
        if (!assetPath.StartsWith("Assets/Art/Pixel/")) return;
        var ti = (TextureImporter)assetImporter;
        ti.textureType = TextureImporterType.Sprite;
        ti.spritePixelsPerUnit = PPU;
        ti.filterMode = FilterMode.Point;
        ti.mipmapEnabled = false;
        ti.textureCompression = TextureImporterCompression.Uncompressed;
        ti.alphaIsTransparency = true;
        ti.wrapMode = TextureWrapMode.Clamp;
    }
}
```

### 5. Phaser 4 / web

Phaser loads Aseprite's json-array export directly. Not run — check before use (Phaser 3.60+/4 API names; confirm in [[Browser Games with Phaser 4 and HTML5 Canvas]]):

```ts
// scene.ts
import Phaser from "phaser";

export class Play extends Phaser.Scene {
  preload() {
    this.load.aseprite("hero", "sprites/hero.png", "sprites/hero.json");
  }
  create() {
    this.anims.createFromAseprite("hero"); // one animation per Aseprite tag
    const hero = this.add.sprite(160, 90, "hero").play({ key: "run", repeat: -1 });
    hero.setScale(3); // integer scale only
  }
}

// main.ts — pixel-art config
new Phaser.Game({
  type: Phaser.AUTO,
  width: 320, height: 180,
  pixelArt: true,            // nearest filtering + roundPixels
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Play],
});
```

Plain HTML/CSS sprite (an app mascot or loading animation) — not run, check before use:

```css
.mascot {
  width: 32px; height: 32px;
  background: url("mascot-sheet.png") 0 0 / 256px 32px; /* 8 frames in a row */
  image-rendering: pixelated;            /* crisp scaling */
  transform: scale(4); transform-origin: top left;
  animation: mascot-run 0.8s steps(8) infinite;
}
@keyframes mascot-run { to { background-position: -256px 0; } }
@media (prefers-reduced-motion: reduce) { .mascot { animation: none; } }
```

### 6. Roblox (UI sprite animation)

Roblox has no sprite-animation component for `ImageLabel`; step `ImageRectOffset` yourself. Keep each sheet ≤ 1024×1024 (Roblox downscales larger uploads; see [[3D Modelling & Blender for Roblox]] on the 1024 cap). Upload with Asphalt or Open Cloud ([[Roblox Dev Tooling]]).

Not run — check before use (Luau, client `LocalScript` or ModuleScript):

```lua
--!strict
-- SpriteAnimator: plays a grid sprite sheet on an ImageLabel/ImageButton.
local RunService = game:GetService("RunService")

export type Sheet = {
	image: string,        -- "rbxassetid://123"
	frameSize: Vector2,   -- e.g. Vector2.new(64, 64)
	columns: number,
	frameCount: number,
	fps: number,
	loop: boolean,
}

local SpriteAnimator = {}

function SpriteAnimator.play(label: ImageLabel | ImageButton, sheet: Sheet): () -> ()
	label.Image = sheet.image
	label.ImageRectSize = sheet.frameSize
	label.ResampleMode = Enum.ResamplerMode.Pixelated -- crisp pixel art
	local elapsed, frame = 0, 0
	local conn: RBXScriptConnection
	conn = RunService.RenderStepped:Connect(function(dt)
		elapsed += dt
		local nextFrame = math.floor(elapsed * sheet.fps)
		if nextFrame >= sheet.frameCount then
			if not sheet.loop then conn:Disconnect() return end
			nextFrame %= sheet.frameCount
		end
		if nextFrame ~= frame then
			frame = nextFrame
			local col = frame % sheet.columns
			local row = frame // sheet.columns
			label.ImageRectOffset = Vector2.new(col * sheet.frameSize.X, row * sheet.frameSize.Y)
		end
	end)
	return function() conn:Disconnect() end -- call to stop
end

return SpriteAnimator
```

Export Roblox sheets **without** `--trim` and with `--sheet-type rows` or `columns` so every frame sits on a fixed grid.

## What great looks like (acceptance checklist)
- [ ] One pixel density across the game (same PPU / tile size); no sprite scaled by a non-integer factor on screen.
- [ ] Nearest filtering, mipmaps off, clamp wrap; no seams or neighbour bleeding at any zoom used in the game.
- [ ] Every animation tag name matches the code's animation keys; a missing tag fails a CI check, not a playtest.
- [ ] Silhouettes read in black-fill test (fill the sprite black: the pose is still clear).
- [ ] Palette file in the repo; all sprites use it (or palette swaps are documented).
- [ ] Sources (`.aseprite`, `.spine`, `.kra`) committed; exports are reproducible by one script.
- [ ] Sheets inside platform limits (Roblox ≤ 1024², mobile ≤ 2048² unless measured).
- [ ] Reduced-motion setting stops or slows decorative sprite animation in apps and web.
- [ ] Tool licences recorded (Aseprite seats, Spine edition and revenue tier) and asset-pack licences in `CREDITS.md`.

## Worked example: a 2D roguelite in Godot 4
**Project:** a top-down roguelite, 16×16 tiles, 384×216 base resolution, one artist plus one programmer.

1. **Tools:** artist buys Aseprite (US$19.99); programmer uses Pixelorama for placeholders so no second licence is needed for code-side tweaks. Palette: a 32-colour Lospec palette saved as `art/palette.gpl`.
2. **Files:** `art/characters/hero.aseprite` with tags `idle`, `run`, `dash`, `attack_1`, `attack_2`, `hurt`, `die`; enemies one file each; `art/fx/` for hit sparks (8 frames, 16 fps).
3. **Export:** `export_sprites.sh` runs in a pre-commit hook and CI; output to `build/sprites/` (committed, because the Godot CI image doesn't have Aseprite).
4. **Import:** the `@tool` script above builds `SpriteFrames` per character; `AnimatedSprite2D` plays them; an `AnimationTree` state machine (see [[Animation in Engines]]) switches states.
5. **Settings:** Nearest filter, `stretch/mode = viewport`, `scale_mode = integer`, snap transforms to pixel. Camera uses `position_smoothing` but rounds its final position in `_process` to avoid shimmer.
6. **Budget:** hero sheet 512×256 packed; all enemies of a biome in one 1024×1024 atlas; checked in the Godot profiler's video memory view.
7. **Result:** an artist saves in Aseprite, the hook re-exports, Godot reimports on focus, and the change is in-game within seconds.

## Second worked example: animated pixel mascot for a Discord bot dashboard and embeds
**Project:** a Discord moderation bot with a web dashboard (Next.js) and bot embeds.

1. **Asset:** a 32×32 mascot with tags `idle` (6 frames), `wave` (8), `alert` (4). Drawn in Pixelorama (free, MIT) to keep the project's cost at zero.
2. **Web dashboard:** CSS `steps()` animation (snippet above) with `image-rendering: pixelated`, scaled ×4; `prefers-reduced-motion` freezes it on frame 0.
3. **Discord embeds:** Discord embeds can't run sprite sheets, so export each tag as an animated **GIF or animated WebP** (Aseprite: `--save-as mascot-{tag}.gif` with `--split-tags`; Pixelorama: Export → GIF). Keep GIFs under a few hundred KB; upscale ×4 with nearest-neighbour *before* export (Discord scales thumbnails smoothly and blurs small pixel art).
4. **Bot avatar and banner:** static frame upscaled ×8 to 256×256 nearest-neighbour; app icon rules in [[Icon Libraries]].
5. **Licence:** original art, so only the tool licence matters (MIT tool, art is the team's). Recorded in `CREDITS.md` anyway.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Upscaling pixel art with bilinear/bicubic (blurry sprites) | Nearest-neighbour, integer factors only; `image-rendering: pixelated`, `FilterMode.Point`, `ResamplerMode.Pixelated` |
| Telling users to download a "free Aseprite build" from a third-party site | The EULA forbids redistribution; buy it, compile it yourself for personal use, or use LibreSprite/Pixelorama |
| Packing frames edge to edge | 1–2 px extrude plus padding; `filter_clip` in Godot |
| Using `--trim` and then ignoring offsets (sprite jitters between frames) | Respect `spriteSourceSize` or export untrimmed |
| Hard-coding frame timings in code | Use Aseprite per-frame durations from the JSON |
| Recommending Spine Essential for mesh-deformed characters | Meshes need Professional; check revenue tier |
| Building Roblox sheets at 2048² or 4096² | ≤ 1024² per sheet; split by tag |
| Mixing 1×, 2× and 3× pixel art in one scene | One density; redraw or scale art up front to match |
| Starting a new project on DragonBones | Use Spine or engine-native rigs |
| Claiming tool output is restricted by GPL (LibreSprite, Krita) | GPL covers the tool, not the art you make |

## FAQ
**Can I sell sprites I made in Aseprite, Pixelorama or LibreSprite?** Yes. The tool's licence covers the program, not your art. The exception is any asset pack or palette you imported that carries its own terms.

**Is compiling Aseprite from source legal?** For your own use, yes (EULA 2(g)). Sharing that build with a team or the public is not; each user compiles their own or buys a copy.

**Spine or Godot bones?** Godot-only project with a few rigged characters → `Skeleton2D` is free and fine. Multiple engines, many skins, mesh deformation, or an animator who already knows Spine → Spine Professional, and budget for Enterprise if the company passes US$500,000.

**What resolution should pixel art be?** Choose a base resolution that scales by whole numbers to 1080p and 1440p (for example 480×270 → ×4 = 1920×1080, ×(16/3) for 1440p is not whole, so use letterboxing or `canvas_items` for 1440p).

**How do I make palette-swapped enemies?** Keep the sprite in a fixed index palette, then swap in a shader with a 1-pixel-high palette texture lookup, or use Aseprite's palette → export variants in the CLI with `--palette`.

**Animated GIF or WebP for web?** WebP or AVIF animations are smaller; GIF is the safe choice for Discord, email and old clients. For in-app use, CSS sprites or Lottie/Rive are lighter than video.

## Pitfalls
- **Camera smoothing re-blurs crisp art.** Round the final camera position to whole pixels, or render to a low-res viewport and scale it up.
- **Sub-pixel movement** at 1× causes "wobbling" sprites. Snap the sprite's drawn position, keep physics positions as floats.
- **Different PPU per sprite** in Unity makes characters different sizes. Enforce with an `AssetPostprocessor`.
- **Atlas compression** (DXT/ASTC) smears pixel art. Use uncompressed or high-quality formats for small sheets.
- **Artists exporting by hand** drift from the naming scheme. Script the export and fail CI on unknown tag names.
- **Spine runtime/editor version mismatch** breaks loading. Pin the runtime version to the editor version that exported the data.

## Unverified / changes fast
- Aseprite price confirmed only on Steam (US$19.99, 2026-12-01); the official buy page did not render a price.
- Spine prices were shown with a discount on 2026-12-01 (possibly a seasonal sale); list prices $99 / $449.
- Live2D Cubism revenue thresholds, Spriter Pro, TexturePacker prices: **unverified**.
- Godot 2D IK experimental status in 4.6/4.7: **unverified**.
- Phaser 4 `createFromAseprite` naming: confirmed for Phaser 3.60; check Phaser 4 docs.
- Aseprite CLI flags: from docs known up to 2026; run `aseprite --help`.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Pixelorama is listed there as a Godot app to study; Celeste's controller for movement feel.
- [[Game Feel and Juice]] — animation timing and anticipation.
- [[Free Game Assets & Licences]] — Kenney's pixel packs (CC0) for placeholders.
- Aseprite CLI docs: https://www.aseprite.org/docs/cli/
- Lospec palette list: https://lospec.com/palette-list

## Sources
- Aseprite Steam price via Steam store API (appid 431730), US$19.99, fetched 2026-12-01.
- Aseprite EULA, `EULA.txt` in https://github.com/aseprite/aseprite (sections 2(c), 2(g)), fetched 2026-12-01; last commit 2026-11-20.
- Aseprite buy page https://www.aseprite.org/buy/ (platforms Windows/macOS/Ubuntu, Steam key option, Paddle/itch.io), fetched 2026-12-01.
- Spine purchase page https://esotericsoftware.com/spine-purchase (editions, $500,000 rule, runtime terms), fetched 2026-12-01; Spine Runtimes Licence header "Last updated April 5, 2025" in https://github.com/EsotericSoftware/spine-runtimes (2026-12-01).
- Pixelorama MIT licence and last commit 2026-11-30: https://github.com/Orama-Interactive/Pixelorama (2026-12-01).
- LibreSprite GPL-2.0 and fork history: https://github.com/LibreSprite/LibreSprite README and `LICENSE.txt` (2026-12-01).
- Piskel Apache-2.0: https://github.com/piskelapp/piskel (2026-12-01).
- DragonBonesJS MIT, last commit 2025-05-24: https://github.com/DragonBones/DragonBonesJS (2026-12-01).
- Godot Aseprite Wizard last commit 2026-11-11: https://github.com/viniciusgerevini/godot-aseprite-wizard (licence from project page, file not fetched).
- Free Texture Packer last commit 2026-11-24: https://github.com/odrick/free-tex-packer.
- Unity Aseprite Importer, Phaser Aseprite loader, Godot pixel-snap settings: from documentation known up to 2026, not re-fetched.

## Related
- [[Animation in Engines]] · [[Animation and VFX in Roblox]] · [[Tilemaps and Level Design Workflow]] · [[Browser Games with Phaser 4 and HTML5 Canvas]]
- [[Texture and VFX Tools]] · [[Free Game Assets & Licences]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Colour & Palette Tools]]
- [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] · [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Tools & Assets MOC]]
