---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, textures, compression, bc7, astc, etc2, ktx2, basis-universal, godot, unity, unreal, webgl, webgpu]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Pick the right GPU texture format per platform and map type (BC1/BC4/BC5/BC7/BC6H on desktop and console, ASTC and ETC2 on mobile, KTX2 with Basis Universal ETC1S/UASTC for web and cross-platform), with memory maths, sRGB vs linear rules, normal-map handling, the CLI tools (KTX-Software `ktx create`, basisu, astcenc, texconv, Compressonator), engine import settings for Unity, Godot, Unreal and Roblox, and a CI script that builds KTX2 textures for a web 3D site."
use-when: ["textures use too much memory or download size in a game or web 3D app", "choosing BC7 vs ASTC vs ETC2 vs KTX2/Basis for a target platform", "setting texture import/compression options in Unity, Godot or Unreal", "building KTX2 textures for three.js, Babylon.js or PlayCanvas", "fixing banding, blocky normals, wrong colours (sRGB) or blurry UI after compression"]
stack: [ktx-software, basisu, astcenc, directxtex, compressonator, unity, godot, unreal, threejs, nodejs, gltf-transform]
level: intermediate
verified: 2026-12-01
---

# Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal

PNG and JPEG are **download** formats: the GPU cannot read them, so the engine decodes them to raw RGBA in memory (4 bytes per pixel, plus a third more for mipmaps). **GPU texture formats** (BCn, ASTC, ETC2) stay compressed in video memory and are sampled directly, cutting memory 4–8× and improving bandwidth and battery life. This note picks formats per platform and map type, shows the tools and engine settings, and gives a working pipeline for web. Texture *creation* tools are in [[Texture and VFX Tools]]; asset folder layout and per-stack import in [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

> [!summary] TL;DR
> - **Desktop/console (DirectX, Vulkan, Metal on Mac):** **BC7** for colour/albedo and anything with alpha, **BC5** for normal maps (two channels, rebuild Z), **BC4** for single masks (roughness, height, AO), **BC6H** for HDR (skyboxes, lightmaps), **BC1** only when size matters more than quality.
> - **Mobile (iOS, Android, Quest):** **ASTC** everywhere modern (pick block size per map: 4×4 or 5×5 for UI/normals, 6×6 for albedo, 8×8 for large terrain/background); **ETC2** as the fallback for older Android/WebGL; PVRTC is legacy.
> - **Web and "one file for all GPUs":** **KTX2 + Basis Universal**. **ETC1S** = smallest download, lower quality (albedo, backgrounds); **UASTC** (+ zstd) = high quality, transcodes to BC7/ASTC (normals, UI, hero textures); **UASTC HDR** exists for HDR in newer basisu (**unverified** support per runtime). three.js `KTX2Loader`, Babylon, PlayCanvas and glTF (`KHR_texture_basisu`) read it.
> - **sRGB for colour, linear for data.** Albedo, emissive and UI: sRGB formats. Normals, roughness/metal/AO, masks, height: linear. Wrong flags are the #1 cause of "washed out" or "too dark" textures.
> - **Tools:** KTX-Software **`ktx create`** (replaces `toktx`; legacy tools deprecated in 4.4 and scheduled for removal in 4.5), **basisu**, **astcenc** (Arm, Apache-2.0), **texconv** (DirectXTex, MIT), **Compressonator** (AMD), **gltf-transform** for glTF batches. Engines (Unity, Godot, Unreal) compress on import; Roblox compresses for you.

## Use this note when
- A game uses too much VRAM/RAM, crashes on low-end phones, or a web scene downloads 100 MB of PNGs.
- You need to set platform overrides in Unity, VRAM compression in Godot, or texture groups in Unreal.
- You are building a three.js/Babylon/PlayCanvas site and want small, fast textures.
- Compressed textures show blocks, banding, green normal-map seams or wrong brightness.
- Wrong note? Desktop app icons and UI images (WPF/WinUI/Electron) normally stay PNG/SVG/WebP; see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]. Web images in HTML (`<img>`) use AVIF/WebP, not KTX2; see [[Web Performance and Core Web Vitals]].

Part of [[Tools & Assets MOC]].

---

## Format reference

| Format | Bits/pixel | Channels | Platforms | Use for | Notes |
|---|---|---|---|---|---|
| **BC1** (DXT1) | 4 | RGB (+1-bit alpha) | Desktop, console | Cheap albedo without alpha | Visible blocks on gradients |
| **BC3** (DXT5) | 8 | RGBA | Desktop, console | Legacy alpha | Prefer BC7 |
| **BC4** | 4 | R | Desktop, console | Single masks, height, AO | Linear |
| **BC5** | 8 | RG | Desktop, console | **Normal maps** (XY, rebuild Z) | Linear |
| **BC6H** | 8 | RGB HDR (half float) | Desktop, console | HDR skies, lightmaps, IBL | Signed/unsigned variants |
| **BC7** | 8 | RGB/RGBA | Desktop, console (DX11+, Vulkan, Metal on Apple silicon) | **Albedo, UI, alpha** | Best LDR quality; slow to encode |
| **ETC1** | 4 | RGB | Old Android, WebGL1 | Legacy | No alpha |
| **ETC2 / EAC** | 4 (RGB), 8 (RGBA) | RGB/RGBA, R11/RG11 (EAC) | OpenGL ES 3.0+ (all modern Android), WebGL2 on many devices | Mobile fallback | Mandatory in GLES 3.0 |
| **ASTC LDR** | 8 (4×4) … 3.56 (6×6) … 2 (8×8) … 0.89 (12×12) | Any | iOS (A8+), most Android since ~2016, Quest, Apple silicon Macs, some desktop GPUs via Vulkan (**unverified** broad desktop support) | **Everything on mobile** | Pick block per map |
| **ASTC HDR** | as above | HDR | Newer mobile GPUs | HDR on mobile | Not universal |
| **PVRTC** | 2 or 4 | RGB/RGBA | Old iOS (PowerVR) | Legacy only | Square power-of-two |
| **Basis ETC1S** (in KTX2) | ~1–2 on disk (supercompressed); transcodes to ETC1/BC1/ASTC/etc. | RGB/RGBA | Any (transcoded at load) | Small downloads, albedo | Lower quality |
| **Basis UASTC LDR** (in KTX2, zstd) | 8 in GPU after transcode; smaller on disk with RDO + zstd | RGBA | Any (transcodes to BC7/ASTC/ETC2) | Normals, UI, hero textures | Larger than ETC1S |
| **Basis UASTC HDR** | — | HDR | Newer transcoders | HDR on web | **Unverified** runtime support |

### Memory maths (2048 × 2048, with full mip chain ≈ ×1.33)

| Format | Base level | With mips |
|---|---|---|
| RGBA8 (PNG decoded) | 16.0 MB | ~21.3 MB |
| BC7 / BC3 / BC5 / ASTC 4×4 | 4.0 MB | ~5.3 MB |
| BC1 / BC4 / ETC2 RGB | 2.0 MB | ~2.7 MB |
| ASTC 6×6 | ~1.8 MB | ~2.4 MB |
| ASTC 8×8 | 1.0 MB | ~1.3 MB |

Formula: `bytes = width × height × bpp / 8`, then ×1.33 for mips. A character with three 2048 maps in RGBA8 costs ~64 MB; in BC7/BC5/BC4 ~13 MB; in ASTC 6×6 ~7 MB.

## Which format for which map

| Map type | Colour space | Desktop | Mobile | Web (KTX2) | Notes |
|---|---|---|---|---|---|
| Albedo/base colour (opaque) | sRGB | BC7 (or BC1 for cheap) | ASTC 6×6 | ETC1S (or UASTC for hero) | |
| Albedo with alpha (foliage, decals) | sRGB | BC7 | ASTC 6×6/5×5 | UASTC | Alpha-tested foliage: check mip alpha coverage |
| UI, icons, text atlases | sRGB | BC7 or uncompressed | ASTC 4×4 or uncompressed | UASTC or PNG | Small UI often best uncompressed; no mips for pixel-exact UI |
| Pixel art | sRGB | Uncompressed (RGBA8) | Uncompressed | PNG | Compression smears pixels ([[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]]) |
| Normal map | Linear | **BC5** | ASTC 4×4/5×5 (normal mode) | UASTC (+ zstd) | Never ETC1S for normals |
| ORM / roughness-metal-AO packed | Linear | BC7 (or BC1 if no alpha) | ASTC 6×6 | UASTC or ETC1S | Pack channels ([[Texture and VFX Tools]]) |
| Single mask / height | Linear | BC4 | ASTC 6×6 or EAC R11 | UASTC | |
| Emissive | sRGB | BC7/BC1 | ASTC 6×6 | ETC1S | |
| HDR sky / IBL / lightmap | Linear HDR | BC6H | ASTC HDR or RGBM/RGBE in LDR | UASTC HDR (if supported) or `.hdr`/RGBE | |
| Terrain splat/control maps | Linear | Uncompressed or BC7 | Uncompressed or ASTC 4×4 | PNG | Compression blends layers wrongly |
| Flipbook VFX | sRGB | BC7 | ASTC 6×6 | ETC1S/UASTC | Keep padding between frames |

## Tools

| Tool | Formats | Licence | Typical use |
|---|---|---|---|
| **KTX-Software** (`ktx create`, `ktx info`, `ktx validate`; legacy `toktx`) | KTX2 with Basis ETC1S/UASTC, raw Vulkan formats incl. BCn/ASTC, zstd | Apache-2.0 | Web/cross-platform KTX2 |
| **basisu** (Binomial) | `.basis`/KTX2 ETC1S, UASTC LDR/HDR | Apache-2.0 | Encoder with the newest Basis features |
| **astcenc** (Arm) | ASTC LDR/HDR | Apache-2.0 | Mobile textures, quality testing |
| **texconv** (Microsoft DirectXTex) | DDS BC1–BC7, BC6H | MIT | Desktop/DirectX pipelines |
| **Compressonator** (AMD) | BCn, ASTC, ETC; GUI + CLI; quality metrics | MIT | Compare quality, batch |
| **NVIDIA Texture Tools Exporter** | BCn, DDS | Proprietary free | Photoshop plugin/standalone |
| **gltf-transform** | KTX2 for glTF (calls KTX-Software), WebP/AVIF | MIT | Batch glTF optimisation |
| **Engine importers** | Everything per platform | — | Unity/Godot/Unreal do it for you |

### Commands (verify flags against your installed version)

Not run — check before use. KTX-Software 4.4.x; `ktx create` takes an explicit Vulkan `--format` and does not resize (unlike `toktx`).

```bash
# Albedo -> KTX2, Basis ETC1S, sRGB, mipmaps (small download)
ktx create --format R8G8B8A8_SRGB --encode basis-lz --clevel 2 --qlevel 160 \
  --generate-mipmap albedo.png albedo.ktx2

# Normal map -> KTX2, UASTC, linear, zstd supercompression
ktx create --format R8G8B8A8_UNORM --encode uastc --uastc-quality 2 --zstd 18 \
  --generate-mipmap --normal-mode normal.png normal.ktx2

# ORM (linear data) -> UASTC with RDO for smaller files
ktx create --format R8G8B8A8_UNORM --encode uastc --uastc-quality 2 \
  --uastc-rdo --uastc-rdo-l 1.0 --zstd 18 --generate-mipmap orm.png orm.ktx2

ktx info albedo.ktx2
ktx validate albedo.ktx2

# Legacy equivalent (toktx, removed in 4.5)
toktx --t2 --encode uastc --uastc_quality 2 --zcmp 18 --genmipmap normal.ktx2 normal.png

# Desktop DDS with DirectXTex texconv: BC7 sRGB albedo, BC5 normal, full mips
texconv -f BC7_UNORM_SRGB -m 0 -y -o out albedo.png
texconv -f BC5_UNORM -m 0 -y -o out normal.png

# ASTC with astcenc (sRGB colour 6x6; normal map 5x5 with normal mode)
astcenc -cs albedo.png albedo.astc 6x6 -medium
astcenc -cn normal.png normal.astc 5x5 -thorough -normal
```

Flag names such as `--normal-mode`, `--uastc-rdo-l`, `--clevel`/`--qlevel` and astcenc's `-cn`/`-normal` are from memory of 2024–2025 versions; run `ktx create --help` and `astcenc -help` first.

## Engine settings

### Unity 6
- Texture import: set **Texture Type** (Default, Normal map, Sprite, Single Channel) correctly; it decides sRGB and normal encoding.
- **Platform overrides**: Standalone → BC7 (RGBA), BC5 auto for normal maps, BC4 for single channel; Android/iOS → ASTC with per-texture block size (6×6 default for colour, 4×4/5×5 for normals/UI). Unity 6's Android default texture compression is ASTC (**verify** in Player Settings → Texture Compression Formats; you can list ASTC + ETC2 fallback).
- **Crunch compression** reduces *disk* size for DXT/ETC, not GPU memory; slower imports; prefer for downloadable content.
- **Max Size** per platform: 2048 desktop, 1024 mobile for most props.
- Script it with an `AssetPostprocessor`:

Not run — check before use.

```csharp
// TexturePlatformRules.cs - enforces formats by naming convention (Editor folder)
using UnityEditor;
using UnityEngine;

public sealed class TexturePlatformRules : AssetPostprocessor
{
    private void OnPreprocessTexture()
    {
        var ti = (TextureImporter)assetImporter;
        var path = assetPath.ToLowerInvariant();
        bool isNormal = path.EndsWith("_n.png") || path.EndsWith("_normal.png");
        bool isMask = path.EndsWith("_orm.png") || path.EndsWith("_mask.png") || path.EndsWith("_h.png");
        bool isUi = path.Contains("/ui/");

        if (isNormal) ti.textureType = TextureImporterType.NormalMap;
        ti.sRGBTexture = !(isNormal || isMask);
        ti.mipmapEnabled = !isUi;

        Set(ti, "Standalone", isNormal ? TextureImporterFormat.BC5 : TextureImporterFormat.BC7, 2048);
        var mobile = isUi || isNormal ? TextureImporterFormat.ASTC_5x5 : TextureImporterFormat.ASTC_6x6;
        Set(ti, "Android", mobile, isUi ? 2048 : 1024);
        Set(ti, "iPhone", mobile, isUi ? 2048 : 1024);
    }

    private static void Set(TextureImporter ti, string platform, TextureImporterFormat fmt, int maxSize)
    {
        var s = ti.GetPlatformTextureSettings(platform);
        s.overridden = true; s.format = fmt; s.maxTextureSize = maxSize;
        s.compressionQuality = 50;
        ti.SetPlatformTextureSettings(s);
    }
}
```

### Godot 4.x
- Import dock: **Compress → Mode = VRAM Compressed** for 3D textures (S3TC/BPTC on desktop, ETC2/ASTC on mobile); **Lossless** for pixel art and UI; **Basis Universal** mode exists for a single portable file (larger quality trade-offs).
- **Normal Map** import option: set to Enable for normal maps (uses RGTC/BC5 where possible).
- Project Settings → Rendering → Textures → **VRAM Compression**: enable *Import S3TC BPTC* for desktop and *Import ETC2 ASTC* for mobile exports; both if you ship both.
- `High Quality` import flag selects BPTC (BC7) on desktop / ASTC on mobile instead of S3TC/ETC2.
- Detect 3D: Godot auto-switches textures used in 3D to VRAM Compressed on first use; set it explicitly via import presets ([[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] has a preset script).

### Unreal Engine 5
- **Compression Settings** per texture: Default (BC1/BC3 → BC7 with "BC7" setting), Normalmap (BC5), Masks (no sRGB, BC1/BC7), Grayscale (BC4), HDR (BC6H for HDR Compressed), UserInterface2D (uncompressed BGRA).
- Android cooking: ASTC (or ETC2 for older devices); iOS: ASTC.
- **Oodle Texture** RDO in UE reduces package size with small quality loss; set per project/texture group (**unverified** defaults in 5.6+).
- Texture groups + LOD bias set max sizes per platform.

### Roblox
- You upload PNG/JPG/TGA; Roblox converts and compresses per device automatically. You control **source resolution** (plan for 1024 px max per [[3D Modelling & Blender for Roblox]]), channel content (SurfaceAppearance ColorMap/NormalMap/RoughnessMap/MetalnessMap separately, not packed) and sprite-sheet layout. No format choice exists.

### Web (WebGL2 / WebGPU)
- WebGL extensions: `WEBGL_compressed_texture_s3tc(_srgb)`, `EXT_texture_compression_bptc` (BC7), `EXT_texture_compression_rgtc` (BC4/5), `WEBGL_compressed_texture_etc`, `WEBGL_compressed_texture_astc`. Support differs by device; desktop browsers usually have BCn, mobile ETC2/ASTC.
- WebGPU features: `texture-compression-bc`, `texture-compression-etc2`, `texture-compression-astc` (request at device creation).
- This patchwork is why **KTX2 + Basis** exists: ship one file, transcode at load to whatever the device supports (BC7, ASTC, ETC2, or RGBA fallback).

---

## Worked example: KTX2 texture pipeline for a three.js product/game site (Node + CI)

Goal: a web 3D experience (product configurator or browser game) with 40 glTF models and 160 textures. Before: 180 MB PNG downloads, 900 MB GPU memory on phones. Target: < 25 MB download for the first scene and < 250 MB GPU memory.

1. **Name textures by role** in the source folder: `*_albedo.png`, `*_normal.png`, `*_orm.png`, `*_emissive.png`, `*_ui.png`.
2. **Resize** to budget first (`sharp`): 2048 max for hero, 1024 for props, power-of-two where mips matter.
3. **Encode** per role with the script below (ETC1S for albedo/emissive, UASTC for normals/ORM/UI).
4. **Rewrite glTF** to reference `.ktx2` with `KHR_texture_basisu` (gltf-transform does this when it runs the encoding; the script shows the manual way for loose textures).
5. **Load** with `KTX2Loader.detectSupport(renderer)` (example in [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]]); host the Basis transcoder files (`basis_transcoder.js/.wasm`) on your own origin.
6. **CI check**: fail the build if any texture is still PNG in `public/models/`, or any KTX2 exceeds its role budget.

Not run — check before use. Node 22; requires KTX-Software 4.4+ on PATH (`ktx`), `npm i sharp fast-glob p-limit`.

```js
// build-textures.mjs - resize + encode textures to KTX2 by role, with a size report
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";
import sharp from "sharp";
import pLimit from "p-limit";

const run = promisify(execFile);
const SRC = "assets/textures";
const OUT = "public/textures";
const TMP = ".cache/textures";
const limit = pLimit(Math.max(1, (await import("node:os")).cpus().length - 1));

const ROLES = [
  { match: /_albedo\.png$/, max: 2048, args: ["--format", "R8G8B8A8_SRGB", "--encode", "basis-lz", "--clevel", "2", "--qlevel", "160"] },
  { match: /_emissive\.png$/, max: 1024, args: ["--format", "R8G8B8A8_SRGB", "--encode", "basis-lz", "--qlevel", "128"] },
  { match: /_normal\.png$/, max: 2048, args: ["--format", "R8G8B8A8_UNORM", "--encode", "uastc", "--uastc-quality", "2", "--zstd", "18", "--normal-mode"] },
  { match: /_orm\.png$/,    max: 1024, args: ["--format", "R8G8B8A8_UNORM", "--encode", "uastc", "--uastc-quality", "1", "--uastc-rdo", "--zstd", "18"] },
  { match: /_ui\.png$/,     max: 2048, args: ["--format", "R8G8B8A8_SRGB", "--encode", "uastc", "--uastc-quality", "3", "--zstd", "18"], mips: false },
];

const files = await fg(`${SRC}/**/*.png`);
const report = [];
await Promise.all(files.map(file => limit(async () => {
  const role = ROLES.find(r => r.match.test(file));
  if (!role) { console.warn(`No role for ${file}; name it *_albedo/_normal/_orm/_emissive/_ui`); return; }

  const rel = path.relative(SRC, file);
  const resized = path.join(TMP, rel);
  const out = path.join(OUT, rel.replace(/\.png$/, ".ktx2"));
  await mkdir(path.dirname(resized), { recursive: true });
  await mkdir(path.dirname(out), { recursive: true });

  const meta = await sharp(file).metadata();
  const size = Math.min(role.max, Math.max(meta.width ?? 0, meta.height ?? 0));
  const pot = 2 ** Math.floor(Math.log2(size));                       // power of two for clean mips
  await sharp(file).resize(pot, pot, { fit: "fill", kernel: "lanczos3" }).png().toFile(resized);

  const args = ["create", ...role.args, ...(role.mips === false ? [] : ["--generate-mipmap"]), resized, out];
  await run("ktx", args);
  await run("ktx", ["validate", out]);

  const [before, after] = await Promise.all([stat(file), stat(out)]);
  report.push({ file: rel, px: pot, pngKB: Math.round(before.size / 1024), ktx2KB: Math.round(after.size / 1024) });
})));

report.sort((a, b) => b.ktx2KB - a.ktx2KB);
console.table(report.slice(0, 20));
const total = report.reduce((s, r) => s + r.ktx2KB, 0);
console.log(`Total KTX2: ${(total / 1024).toFixed(1)} MB for ${report.length} textures`);
if (total > 25 * 1024) { console.error("Over the 25 MB budget"); process.exit(1); }
```

For glTF files, prefer one command per model, which also rewrites the material references:

```bash
# Not run — check before use (gltf-transform CLI 4.x)
gltf-transform uastc in.glb tmp.glb --slots "{normalTexture,occlusionTexture,metallicRoughnessTexture}" --level 2 --zstd 18
gltf-transform etc1s tmp.glb out.glb --slots "{baseColorTexture,emissiveTexture}" --quality 160
gltf-transform validate out.glb
```

Results to expect (typical, not measured here): ETC1S albedo files 6–10× smaller than PNG; UASTC+zstd normals 2–4× smaller than PNG; GPU memory 4–8× lower than decoded PNGs because textures stay compressed after transcoding.

## Second worked example: one Godot 4 game shipping to PC, Steam Deck and Android

Goal: a 3D action game with 1.2 GB of source textures; PC build under 4 GB VRAM use at High, Android build fits 3 GB RAM phones.

1. **Project Settings → Rendering → Textures → VRAM Compression**: enable both *Import S3TC BPTC* and *Import ETC2 ASTC*; Godot then stores both variants and exports the right one per platform.
2. **Import presets** by folder (`res://textures/props/*` etc.): Mode *VRAM Compressed*, *High Quality* on for hero assets (BPTC/ASTC), off for props (S3TC/ETC2); *Normal Map* = Enable on `_n` textures; *Mipmaps* on for 3D, off for UI.
3. **UI and pixel-art HUD**: Mode *Lossless*, no mipmaps, filter nearest for pixel fonts.
4. **Size limits per platform**: Godot's per-platform size limit is coarse, so keep 2048 sources for PC and generate 1024 copies for Android via a texture-size override in a custom `EditorExportPlugin` or by storing a lower-res folder and swapping with a feature tag (`android`) ([[Template - Godot 4 Project]]).
5. **Steam Deck** is a PC (Vulkan, BC formats); test VRAM at 800p with the High preset.
6. **Measure**: Godot's *Debugger → Monitors* (Video RAM) and *Video RAM* tab list every texture with format and size; sort and fix the top 20.
7. **Regression guard**: a small editor script lists any texture imported as *Lossless* inside `res://textures/3d/` and fails CI.

Before/after for a typical 3D level: 2.1 GB → 520 MB VRAM on PC; Android 1.3 GB → 350 MB with ASTC 6×6 and 1024 caps (illustrative figures; measure your own).

### Other projects in brief
- **Unity mobile game**: the `AssetPostprocessor` above; Android target ASTC with ETC2 fallback; verify on a low-end Mali device.
- **Roblox experience**: compress by *planning*: reuse textures, atlases, 512–1024 sizes, fewer unique SurfaceAppearances ([[Performance, Streaming and Mobile]]).
- **Electron/desktop app with a 3D preview**: KTX2 via three.js like the web example; app icons and UI stay PNG/SVG.
- **Unreal PC game**: texture groups with LOD bias for low settings, Oodle Texture for package size, BC7 for hero albedo.

---

## What great looks like (acceptance checklist)
- [ ] Every texture has a role (albedo, normal, ORM, mask, UI, HDR) set by naming or folder, and a format chosen by role and platform.
- [ ] sRGB on colour maps only; data maps linear.
- [ ] Normal maps use BC5 / ASTC normal mode / UASTC, never ETC1S or BC1.
- [ ] Pixel art and small UI stay uncompressed with correct filtering.
- [ ] Per-platform max sizes; mobile 1024 by default.
- [ ] Web: KTX2 with Basis, transcoder self-hosted, size budget enforced in CI.
- [ ] VRAM measured on the lowest target device; top offenders reviewed.
- [ ] Source PNG/TGA/EXR kept in the repo (LFS) so formats can be regenerated ([[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]).

## Common AI mistakes

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| "Use JPEG/WebP to save GPU memory" | GPU decodes to RGBA; only download size shrinks | GPU formats (BC/ASTC/ETC2/KTX2) |
| Normal maps as sRGB | Wrong vectors, lighting artefacts | Linear (Normal map type) |
| ETC1S for normal maps | Blocky, noisy lighting | UASTC / BC5 / ASTC normal |
| BC7 everywhere on mobile | Not supported on most mobile GPUs → decompressed in software or fallback | ASTC/ETC2 |
| ASTC on desktop Windows builds | Not supported by most desktop GPUs (DirectX) | BCn |
| Compressing pixel art | Smears pixels | Uncompressed + nearest filter |
| Non-power-of-two textures with mips on old WebGL1 | Mips disabled/stretched | Power of two or WebGL2 |
| Using `toktx` in new scripts | Deprecated, removal planned in KTX-Software 4.5 | `ktx create` |
| Loading KTX2 in three.js without `detectSupport(renderer)` | Transcoder can't pick a target | Call it after creating the renderer |
| Packing ORM and marking it sRGB | Roughness/metal values shift | Linear |

## FAQ
- **ETC1S or UASTC?** ETC1S for albedo/backgrounds where size matters; UASTC for normals, UI, text, hero textures. Mixed use is normal.
- **Does KTX2 reduce GPU memory?** Yes, after transcoding to a GPU format (BC7/ASTC/ETC2). If the device supports none, the loader falls back to RGBA and memory grows.
- **Which ASTC block size?** 4×4 for UI/normals/text, 5×5 or 6×6 for most colour, 8×8 for large background/terrain colour. Compare visually on device.
- **Is Crunch still worth using in Unity?** For download size of DXT/ETC textures, sometimes; it doesn't change GPU memory. Many teams prefer platform-native formats plus asset-bundle compression.
- **What about AVIF/WebP for textures?** Good for download size and `<img>` on the web; the GPU still decodes them to RGBA. Use KTX2 for 3D.
- **HDR environment maps on the web?** RGBE `.hdr` or prefiltered PMREM in three.js; UASTC HDR KTX2 when your runtime supports it (**unverified**).
- **Why do my compressed textures look blocky at the edges of alpha?** Alpha bleed/padding is missing; dilate colour into transparent pixels before compressing.

## Pitfalls
- **Alpha-tested foliage disappears at distance**: mipmaps average alpha; use alpha-coverage preserving mip generation (Unity "Mip Maps Preserve Coverage", Godot alpha-to-coverage) or scale alpha per mip.
- **Seams on UV islands**: compression blocks cross islands; add 4–8 px padding (more for 8×8 ASTC).
- **Banding in gradients/skies**: BC1/ETC1S can't hold smooth gradients; use BC7/UASTC or add dithering noise.
- **Green-channel convention** (OpenGL vs DirectX normal maps) is unrelated to compression but often blamed on it; check the engine convention.
- **Huge encode times** (BC7/UASTC at highest quality): cache outputs by content hash in CI.
- **Transcoder version mismatch**: KTX2 files from newer basisu may need a newer transcoder; ship transcoder files from the same three.js/basis version.

## Quick reference

| Platform | Colour | Normal | Mask | HDR | UI |
|---|---|---|---|---|---|
| Windows/Linux PC, Steam Deck, Xbox, PlayStation | BC7 (BC1 cheap) | BC5 | BC4 | BC6H | BC7 or RGBA8 |
| Mac (Apple silicon) | BC7 or ASTC | BC5 or ASTC | BC4 | BC6H | BC7 |
| iOS / iPadOS | ASTC 6×6 | ASTC 4×4–5×5 | ASTC 6×6 | ASTC HDR or RGBM | ASTC 4×4 |
| Android (modern) | ASTC 6×6 | ASTC 4×4–5×5 | ASTC 6×6 / EAC R11 | RGBM / ASTC HDR where supported | ASTC 4×4 |
| Android (old GLES 3.0 only) | ETC2 | ETC2 RGBA / EAC RG11 | EAC R11 | RGBM | ETC2 RGBA |
| Quest (standalone VR) | ASTC 6×6 | ASTC 4×4–5×5 | ASTC 6×6 | — | ASTC 4×4 |
| Web (any) | KTX2 ETC1S | KTX2 UASTC | KTX2 UASTC/ETC1S | `.hdr` / UASTC HDR | KTX2 UASTC or PNG |
| Roblox | Upload PNG (auto) | Upload PNG (auto) | Upload PNG (auto) | — | Upload PNG (auto) |

| Tool | One-liner |
|---|---|
| KTX2 info | `ktx info file.ktx2` |
| KTX2 validate | `ktx validate file.ktx2` |
| DDS BC7 | `texconv -f BC7_UNORM_SRGB -m 0 in.png` |
| ASTC | `astcenc -cs in.png out.astc 6x6 -medium` |
| glTF → KTX2 | `gltf-transform etc1s` / `gltf-transform uastc` |

### Quality testing routine
1. Pick five representative textures per role (a gradient sky, a detailed albedo, a normal map with fine detail, a UI atlas with text, a foliage alpha texture).
2. Encode each with the candidate formats and block sizes.
3. Compare on the **target device** at gameplay distance, not zoomed in on a desktop monitor; use Compressonator or `astcenc -compare`-style metrics (PSNR/SSIM) only to shortlist.
4. Lock the choice into import presets or the build script so it is applied the same way to every new texture.
5. Re-run when the art style changes (stylised flat colour compresses differently from photo textures).

## Checklist
- [ ] Role naming convention documented and enforced by import scripts.
- [ ] Platform overrides set (Unity), VRAM compression flags enabled per export (Godot), compression settings per texture group (Unreal).
- [ ] Web build converts every 3D texture to KTX2; transcoder hosted with the matching version.
- [ ] Budgets per platform for download size and VRAM, checked in CI or by a profiling pass.
- [ ] Visual check on the weakest target device.

## Unverified / changes fast
- Exact `ktx create` flag names (`--normal-mode`, `--uastc-rdo-l`, `--clevel`/`--qlevel`) in 4.4.x; KTX-Software 4.5 release timing.
- UASTC HDR support in three.js/Babylon/PlayCanvas transcoders in 2026.
- Unity 6 default Android texture compression setting and ASTC/ETC2 fallback list.
- Godot 4.6 import option names (High Quality, Basis Universal mode) and per-platform size override mechanism.
- Unreal Oodle Texture defaults; desktop ASTC support via Vulkan.
- Typical size reductions above are illustrative, not measured for this note.

## Real-world references
- Docs: Khronos KTX-Software tools reference (4.4.x), KTX 2.0 spec, `KHR_texture_basisu`; Binomial basis_universal wiki; Arm astcenc docs; Microsoft DirectXTex `texconv` wiki; AMD Compressonator docs; Unity texture import and platform format docs; Godot "Importing images"; Unreal texture compression settings. See [[Official Documentation Directory]].
- Algorithms: block compression basics and colour spaces in [[Algorithms for Images, Audio and Media]].
- Neighbouring: [[Texture and VFX Tools]], [[Performance and Profiling in Engines]], [[Web Performance and Core Web Vitals]], [[Animation and Cool Effects on the Web]].

## Sources
- github.com/KhronosGroup/KTX-Software v4.4.0 discussion and github.khronos.org/KTX-Software tools reference 4.3.2/4.4.2 (`ktx create` successor to `toktx`, explicit `--format`, no resizing; legacy tools except `ktx2ktx2` removed in 4.5; via search summary, 2026-12-01).
- Format bit rates, platform support and engine settings: from documentation knowledge, not re-fetched on 2026-12-01 (see "Unverified / changes fast").

## Related
- [[Tools & Assets MOC]] · [[Texture and VFX Tools]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[3D Modelling & Blender for Roblox]] · [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] · [[Terrain and Procedural World Tools - Gaea, World Machine, Houdini and Geometry Nodes]]
- [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] · [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]]
- [[Performance and Profiling in Engines]] · [[Web Performance and Core Web Vitals]] · [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]]
