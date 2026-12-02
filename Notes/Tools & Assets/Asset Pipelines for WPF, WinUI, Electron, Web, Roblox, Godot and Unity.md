---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, assets, pipeline]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "How to get icons, fonts, images, app icons, sounds, animations and 3D models into WPF, WinUI 3, Electron, web, Roblox, Godot and Unity: the right file formats, folder layout, build settings, code snippets and size budgets."
use-when: ["adding icons, fonts or images to a WPF or WinUI app", "making a multi-size .ico or MSIX logo set", "bundling fonts and SVGs in an Electron or web app", "uploading images and sounds to Roblox in bulk", "importing assets into Godot or Unity with the right settings"]
stack: [wpf, winui, electron, web, react, roblox, godot, unity]
level: intermediate
verified: 2026-11-28
---

# Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity

The other notes in this section tell you *where* to get assets and *whether* you may ship them. This one tells you *how* to get them into each stack without blurry icons, missing fonts or bloated builds.

> [!summary] TL;DR
> - **Keep sources, ship exports.** Store SVG/PSD/Blend/WAV masters in `/art-src` (Git LFS), export to `/assets` per platform with a script.
> - **Icons:** vector everywhere you can (XAML path geometry, `PathIcon`, React components, SVG). Raster only where the platform forces it (Roblox PNG at 2×, Unity sprites).
> - **Fonts:** embed OFL fonts (WPF *Resource*, WinUI `ms-appx:///`, CSS `@font-face` WOFF2, Godot `FontFile`, Unity TMP SDF). Roblox can't upload custom font files — use its font families or image text.
> - **App icons:** Windows `.ico` with 16–256 px layers; MSIX needs a logo set at several scales; Electron needs `.ico`/`.icns`/`.png`.
> - **Sounds:** WAV masters → OGG for Godot/Unity/web, MP3/OGG for Roblox, WAV for tiny UI sounds in WPF.
> - **3D:** GLB for Godot and web, FBX for Roblox and Unity. See [[3D Modelling & Blender for Roblox]].
> - Log every third-party file in `CREDITS.md` as you add it ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).

## Use this note when
- Wiring assets into a project for the first time.
- Something looks blurry, a font falls back to Segoe UI/Arial, or the build is huge.
- Setting up a repeatable export script.
- Wrong note? For picking assets see [[Icon Libraries]], [[Fonts & Typography]], [[Free Game Assets & Licences]], [[Sound Effects and Music Sources and Licences]]. For installers see [[Packaging and Installers]].

## Recommended repo layout

```text
/art-src/            # masters: .fig exports, .svg, .psd/.kra, .blend, .wav  (Git LFS)
/assets/
  icons/             # exported SVG (vector) and PNG (raster platforms)
  fonts/             # .ttf/.woff2 + OFL.txt
  sounds/            # .ogg/.wav exports
  models/            # .glb/.fbx
/tools/export-assets.ps1   # one script that regenerates /assets
CREDITS.md
THIRD-PARTY-NOTICES.txt
```

Git LFS for binaries: `git lfs track "*.psd" "*.blend" "*.wav" "*.fbx"`. See [[Git and GitHub Workflow for a Solo Dev]].

## Format matrix

| Asset | WPF | WinUI 3 | Electron / Web | Roblox | Godot 4 | Unity 6 |
|---|---|---|---|---|---|---|
| UI icons | XAML `Geometry`/`Path`, icon font, or SVG via SharpVectors | `FontIcon` (Segoe Fluent Icons), `PathIcon`, `ImageIcon` + `SvgImageSource` | Inline SVG / React components / sprite | PNG 2× (sprite sheets) | SVG (rasterised at import with Scale) or PNG | PNG sprites; SVG via Vector Graphics package |
| Fonts | TTF/OTF as *Resource* | TTF in `Assets/Fonts` | WOFF2 `@font-face` | Built-ins only | TTF/OTF → `FontFile`, MSDF option | TMP Font Asset (SDF) |
| Images / illustrations | PNG/JPG, `BitmapImage`; vector as XAML | PNG/JPG/SVG | WebP/AVIF/SVG | PNG/JPG upload (moderated) | PNG/WebP; VRAM compression for 3D | PNG/PSD → Sprite/Texture |
| App icon | `.ico` (16–256) set in `.csproj` `ApplicationIcon` | MSIX logo set (Square44x44, Square150x150, Wide310x150, StoreLogo at scale-100…400) | `.ico` (Win), `.icns` (mac), 512 PNG (Linux) | 512×512 experience icon | `.ico`/`.icns` in export presets | Player Settings icons |
| Sounds | WAV (`SoundPlayer`) or MP3 via `MediaPlayer` | `MediaPlayer` (WinRT) | OGG/Opus/MP3 + Web Audio | MP3/OGG | WAV (SFX), OGG (music) | WAV/OGG → Vorbis/ADPCM |
| Animation | Storyboards; Lottie via community libs | Lottie via **LottieGen** (generates Composition code), `AnimatedVisualPlayer` | Lottie (`lottie-web`/dotLottie), Rive, CSS | TweenService, sprite sheets, Animation Editor | AnimationPlayer, Lottie/Rive plugins | Animator, Rive runtime |
| 3D | — (rendered images) | — | GLB + three.js/Babylon | FBX/OBJ | GLB (first-class), `.blend` | FBX, glTF via glTFast |

## WPF

**Icons as resources (not compiled):**

```xml
<!-- Resources/Icons.xaml -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <StreamGeometry x:Key="Icon.Eye">M1 12 C4 5 20 5 23 12 C20 19 4 19 1 12 Z M12 9 A3 3 0 1 0 12.01 9 Z</StreamGeometry>
</ResourceDictionary>
```

```xml
<Path Data="{StaticResource Icon.Eye}" Fill="{DynamicResource TextBrush}" Width="16" Height="16" Stretch="Uniform"
      SnapsToDevicePixels="True"/>
```

- Convert stroke icons to filled outlines first (Inkscape *Stroke to Path*, Figma *Outline stroke*), because `Path.Fill` won't draw strokes defined in the SVG.
- Fonts: Build Action **Resource**, reference `pack://application:,,,/Fonts/#Inter` (family name after the hash, not the file name).
- App icon: `<ApplicationIcon>Assets\app.ico</ApplicationIcon>` in the `.csproj`; tray icon via `NotifyIcon` (WinForms interop) or H.NotifyIcon needs a `.ico` too. See [[Tray Startup Single Instance and Hotkeys]].
- Raster images: set `RenderOptions.BitmapScalingMode="HighQuality"` and provide 2× assets for high-DPI.
- .NET 9+ Fluent theme for WPF changes default control looks — test icons against it ([[Modern Windows Look and Fluent Design]]).

## WinUI 3

```xml
<!-- Built-in Windows 11 glyph -->
<FontIcon FontFamily="{ThemeResource SymbolThemeFontFamily}" Glyph="&#xE72E;"/>   <!-- lock -->

<!-- Custom SVG as image -->
<ImageIcon>
  <ImageIcon.Source>
    <SvgImageSource UriSource="ms-appx:///Assets/Icons/timer.svg"/>
  </ImageIcon.Source>
</ImageIcon>
```

- `SymbolThemeFontFamily` resolves to Segoe Fluent Icons on Windows 11 and falls back to Segoe MDL2 Assets on Windows 10.
- MSIX visual assets: use Visual Studio's *Package.appxmanifest → Visual Assets → Asset Generator* from a 400×400+ source (or a 1024 PNG) to create every scale (100/125/150/200/400) and target-size (16–256) variant.
- Unpackaged WinUI apps still need an `.ico` for the window/taskbar (`AppWindow.SetIcon`).

### MSIX visual asset set (pixel sizes per scale)

Visual Studio's Asset Generator makes these; this table is for checking the output or building them in a script. Base sizes are the scale-100 sizes; multiply by 1.25, 1.5, 2 and 4.

| Manifest asset | Scale-100 | Scale-125 | Scale-150 | Scale-200 | Scale-400 | Notes |
|---|---|---|---|---|---|---|
| `Square44x44Logo` (app list, taskbar) | 44×44 | 55×55 | 66×66 | 88×88 | 176×176 | Also needs `targetsize-16, 24, 32, 48, 256` variants, plus `_altform-unplated` versions so the taskbar icon has no coloured plate |
| `Square150x150Logo` (medium tile) | 150×150 | 188×188 | 225×225 | 300×300 | 600×600 | Windows 11 has no live tiles, but the manifest still requires it |
| `Wide310x150Logo` | 310×150 | 388×188 | 465×225 | 620×300 | 1240×600 | Optional |
| `StoreLogo` | 50×50 | 63×63 | 75×75 | 100×100 | 200×200 | Package logo; the Store listing uses the 300×300 tile you upload in Partner Center instead |
| `SplashScreen` | 620×300 | 775×375 | 930×450 | 1240×600 | 2480×1200 | Used by UWP-style activation; WinUI desktop apps rarely show it |

Sizes follow the Microsoft Learn "App icons and logos" guidance as remembered (**unverified** against the 2026 page). Keep the glyph inside about 80% of the canvas for the unplated taskbar variants; Windows adds no padding.

### Tray icons (WPF/WinUI utilities)

- The notification area draws at **16×16 at 100%**, 20 at 125%, 24 at 150%, 32 at 200%. Ship an `.ico` with **16, 20, 24, 32, 48, 256** layers at minimum.
- Draw the 16 px layer by hand (pixel-snapped), don't let it be downsampled from 256 — a 1 px stroke at 256 becomes mush at 16.
- Windows 11 taskbar can be light or dark. Either provide two icons (dark glyph for light theme, light glyph for dark theme) and swap on `UISettings.ColorValuesChanged`, or use a coloured glyph that reads on both.
- Status variants (enabled, paused, error) as separate `.ico` files, not runtime overlays — overlays blur at 16 px.

### Sprite sheet packing (Roblox, Unity, Godot 2D)

| Tool | Price | Licence | Output |
|---|---|---|---|
| free-tex-packer | Free | MIT | PNG + JSON (generic, Phaser, Unity formats) |
| TexturePacker (CodeAndWeb) | Paid, about €40–€50 per user (**unverified** 2026) | Commercial | Formats for almost every engine; trimming, rotation, multipack |
| Unity Sprite Atlas / Godot AtlasTexture | Free (built in) | Engine licence | Engine-native atlas |
| A Luau script + Asphalt | Free | MIT (Asphalt) | Roblox `ImageRectOffset`/`ImageRectSize` table |

For Roblox: pack icons on a **1024×1024** sheet at a fixed cell size (e.g. 128×128 → 64 icons), padding 2 px, no rotation (Roblox can't un-rotate). Generate a Luau table of `{offset = Vector2, size = Vector2}` per icon name from the packer's JSON.

## Electron and web

- Icons: `lucide-react`, `@phosphor-icons/react`, `@fluentui/react-icons` — named imports so the bundler tree-shakes. For plain HTML, an SVG sprite with `<use href="#id">` (inside markup) keeps requests low.
- Fonts: self-host WOFF2 (Fontsource packages or files in `/public/fonts`), `font-display: swap`, preload the main weight: `<link rel="preload" href="/fonts/InterVariable.woff2" as="font" type="font/woff2" crossorigin>`.
- Images: WebP/AVIF with `<picture>` fallbacks; `loading="lazy"`; explicit `width`/`height` to avoid layout shift.
- Electron app icons: `build/icon.ico` (256 px layer), `build/icon.icns`, `build/icon.png` (512–1024) for electron-builder; Forge uses `packagerConfig.icon` without extension.
- Animations: Lottie via `@lottiefiles/dotlottie-web` (smaller `.lottie` files), Rive via `@rive-app/canvas`.

## Roblox

- **Images:** upload via Asset Manager (bulk import), the Open Cloud Assets API, or **Asphalt/Tarmac** which also generates a Luau module mapping paths to `rbxassetid://` IDs. Everything is moderated; IDs appear only after approval.
- Export UI PNGs at **2×** the on-screen size; white-on-transparent so `ImageColor3` can tint. Max upload resolution 1024×1024 for images (**unverified** current cap) — larger is downscaled. *Re-checked 2026-11-28: the official texture specifications page still says 1024×1024 for texture maps (while also mentioning 4096 elsewhere), and DevForum reports consistently describe larger uploads being shrunk to 1024. Treat 1024 as the cap.*
- **Sprite sheets** cut upload count and memory: one 1024×1024 sheet with 64 icons, then `ImageRectOffset`/`ImageRectSize`.
- **9-slice** panels: `ScaleType = Slice`, `SliceCenter = Rect.new(...)` for chunky buttons that resize cleanly.
- **Sounds:** 2,000 imports per 30 days (ID-verified), MP3/OGG; preload key sounds.
- **Fonts:** pick from Roblox's font families (the built-ins plus the families Roblox added to the Creator Store, set through `TextLabel.FontFace = Font.new("rbxasset://fonts/families/...json")` or a Creator Store font ID). Uploading your own `.ttf`/`.otf` is not supported as of 2026-12 (DevForum threads still treat it as a feature request — **unverified** against any late-2026 announcement); logos and custom lettering go in as images or a sprite-sheet font ([[Fonts & Typography]]).

```lua
-- Generated by Asphalt/Tarmac style tooling (shape varies by tool; not run)
local Assets = require(game.ReplicatedStorage.Assets)
local icon = Instance.new("ImageLabel")
icon.Image = Assets.icons.coin  -- "rbxassetid://123456789"
icon.ScaleType = Enum.ScaleType.Fit
icon.BackgroundTransparency = 1
```

## Godot 4

- SVG icons: Import dock → **Scale** 2.0–4.0 for UI icons, then *Reimport*. For icons tinted by theme, keep them white and use `modulate` or a `Theme` icon colour.
- Fonts: `FontFile` resource; enable **MSDF** for large/scaled text; set the project default font in *Project Settings → GUI → Theme → Custom Font*.
- Textures for 3D: *VRAM Compressed* (default), mipmaps on; for pixel art, *Lossless* + filter *Nearest* (set default texture filter in Project Settings).
- Audio: WAV for short SFX (instant), OGG Vorbis for music (loop flag in import).
- 3D: `.glb` preferred; `.blend` works if Blender is installed and the path is set.
- Export: Godot packs everything into a `.pck` — users can unpack it, which is normal; licences still apply.

## Unity 6

- Sprites: Texture Type *Sprite (2D and UI)*, *Max Size* sensible (512–2048), compression per platform; use **Sprite Atlas** to batch UI.
- Fonts: **TextMeshPro Font Asset Creator** → SDF; dynamic font assets for user-entered text; add fallback font assets for CJK/emoji.
- SVG: `com.unity.vectorgraphics` package (**unverified** status in Unity 6.x) or rasterise in your export script.
- Audio: *Decompress On Load* for short SFX, *Streaming* for music; Vorbis quality 70%.
- 3D: FBX with *Apply Transform*; set Scale Factor 1; convert materials to URP/HDRP.
- Addressables for big asset sets to keep the initial download small.

## Export script example (PowerShell + Inkscape + ffmpeg; not run)

```powershell
# tools/export-assets.ps1 — regenerate raster icons and compressed sounds
$inkscape = "C:\Program Files\Inkscape\bin\inkscape.exe"
Get-ChildItem art-src\icons\*.svg | ForEach-Object {
    foreach ($size in 32, 64, 128) {
        $out = "assets\icons\png\$($_.BaseName)@$size.png"
        & $inkscape $_.FullName --export-type=png --export-width=$size --export-filename=$out
    }
}
Get-ChildItem art-src\sounds\*.wav | ForEach-Object {
    ffmpeg -y -loglevel error -i $_.FullName -c:a libvorbis -q:a 5 "assets\sounds\$($_.BaseName).ogg"
}
# Multi-size Windows .ico from one 1024 PNG (ImageMagick)
magick art-src\app-icon-1024.png -define icon:auto-resize=256,64,48,40,32,24,20,16 assets\app.ico
```

## Size budgets (guidelines, unverified as standards)

| Product | Target |
|---|---|
| Windows tray utility installer | < 20 MB self-contained .NET (trimmed), < 5 MB framework-dependent |
| Electron app | 80–150 MB is normal; keep assets < 10 MB of that |
| Website first load | < 1 MB total, fonts < 150 KB (1–2 WOFF2 files) |
| Roblox experience | Minimise unique textures/meshes; reuse asset IDs |
| Godot/Unity mobile game | < 150 MB initial download (store limits vary) |

See [[Performance and App Size]] and [[Performance, Streaming and Mobile]].

## What great looks like (acceptance checklist)

- [ ] **One command regenerates every export** from `/art-src` (`tools/export-assets.ps1`, `npm run assets`, or an engine import preset). No hand-exported files that nobody can reproduce.
- [ ] **Masters in Git LFS**, exports either generated in CI or committed with a hash check — never edited by hand.
- [ ] **Crisp at every scale** the product runs at: 100/125/150/200% on Windows, 1×/2×/3× on web/mobile, phone and 4K for games. Checked by screenshot, not assumed.
- [ ] **Theme-aware icons:** single-colour UI icons tint from theme tokens (XAML `Foreground`, CSS `currentColor`, Roblox `ImageColor3`, Godot `modulate`), not baked colours.
- [ ] **Fonts load first time, offline:** embedded or self-hosted, correct family name, a tested fallback for CJK/Cyrillic/emoji where users type text.
- [ ] **Budgets met:** fonts, images and audio inside the size budget table below; largest assets listed in the build report.
- [ ] **No unused assets shipped** (tree-shaken icon imports; Unity/Godot export filters; Roblox IDs unused for 30 days reviewed).
- [ ] **Licences travel with files:** `CREDITS.md` + `THIRD-PARTY-NOTICES.txt` updated in the same commit, and the About/Credits screen shows them.
- [ ] **Naming convention** enforced: lowercase-kebab file names, size/variant suffixes (`coin@2x.png`, `tray-on-dark-16.png`, `sfx_ui_click_01.ogg`), no spaces (spaces break Roblox Asphalt paths, CLI scripts and some packagers).

## Naming and folder conventions that scale

| Kind | Pattern | Example |
|---|---|---|
| UI icon | `icon-<name>[-<variant>]@<scale>x.<ext>` | `icon-settings-filled@2x.png` |
| App icon layer | `app-<size>.png` | `app-16.png`, `app-256.png` |
| Sprite sheet | `sheet-<group>-<n>.png` + `.json` | `sheet-hud-1.png` |
| SFX | `sfx_<area>_<action>_<nn>.ogg` | `sfx_ui_click_01.ogg` |
| Music | `mus_<scene>_<mood>_loop.ogg` | `mus_menu_calm_loop.ogg` |
| Texture | `<asset>_<map>.png` with map in `basecolor/normal/orm/emissive` | `crate_wood_normal.png` |
| Model | `<category>_<name>_<lod>.glb` | `prop_barrel_lod0.glb` |

Suffix conventions matter to engines: Godot's import hints (`-col`, `-noimp`, `-loop` node suffixes in glTF), Unity's LOD groups from `_LOD0/_LOD1` names, and texture packers grouping by folder.

## Web: a sharp-based image pipeline (Node, not run — check before use)

```js
// tools/build-images.mjs — npm i -D sharp fast-glob ; node tools/build-images.mjs
import sharp from "sharp";
import fg from "fast-glob";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const widths = [480, 960, 1440, 1920];
const files = await fg("art-src/images/**/*.{png,jpg,jpeg}");

for (const file of files) {
  const name = path.parse(file).name;
  await mkdir("public/img", { recursive: true });
  for (const w of widths) {
    const img = sharp(file).resize({ width: w, withoutEnlargement: true });
    await img.clone().avif({ quality: 55 }).toFile(`public/img/${name}-${w}.avif`);
    await img.clone().webp({ quality: 75 }).toFile(`public/img/${name}-${w}.webp`);
  }
}
console.log(`Processed ${files.length} images`);
```

```html
<picture>
  <source type="image/avif" srcset="/img/hero-480.avif 480w, /img/hero-960.avif 960w, /img/hero-1920.avif 1920w" sizes="(max-width: 800px) 100vw, 1200px">
  <source type="image/webp" srcset="/img/hero-480.webp 480w, /img/hero-960.webp 960w, /img/hero-1920.webp 1920w" sizes="(max-width: 800px) 100vw, 1200px">
  <img src="/img/hero-960.webp" width="1200" height="750" alt="Dashboard showing weekly focus time" fetchpriority="high">
</picture>
```

- Frameworks do this for you: Next.js `next/image` and `next/font`, Astro `<Image>`/`<Picture>` and its Fonts API, Nuxt Image. Use the framework's tool first; hand-roll only for plain Vite/static sites. See [[Web Performance and Core Web Vitals]].
- SVG icons: run **SVGO** (`npx svgo -f art-src/icons -o assets/icons`) and keep `viewBox`; strip `width`/`height` so CSS sizes them.
- Favicons: one SVG favicon + `apple-touch-icon.png` (180×180) + a 32×32 `.ico` fallback + a web manifest with 192 and 512 PNGs (maskable variant for Android) covers modern browsers and PWAs ([[PWAs and Installable Web Apps]]).

## Godot 4: import defaults in code

Godot stores per-file import settings in `.import` sidecar files — **commit them**, and never commit the `.godot/` cache folder.

```gdscript
# res://addons/import_presets/ui_icon_preset.gd — editor-only tool script (not run — check before use)
# Applies UI-icon import settings to every SVG under res://ui/icons/ by editing .import files' params.
@tool
extends EditorScript

func _run() -> void:
	var dir := DirAccess.open("res://ui/icons")
	if dir == null:
		push_error("Missing res://ui/icons")
		return
	for f in dir.get_files():
		if not f.ends_with(".svg"):
			continue
		var cfg := ConfigFile.new()
		var path := "res://ui/icons/%s.import" % f
		if cfg.load(path) != OK:
			continue
		cfg.set_value("params", "svg/scale", 2.0)
		cfg.set_value("params", "mipmaps/generate", false)
		cfg.set_value("params", "process/fix_alpha_border", true)
		cfg.save(path)
	EditorInterface.get_resource_filesystem().scan()
	print("UI icon import settings applied; reimport if needed.")
```

- Simpler alternative for most projects: set the settings once in the Import dock, click **Preset → Set as Default for 'Texture'**, and use per-folder conventions.
- Pixel art: Project Settings → Rendering → Textures → Default Texture Filter = **Nearest**; import with Compress Mode **Lossless**.
- Audio loops: OGG import → **Loop** on; WAV import → Loop Mode **Forward** with loop points.
- Export presets: exclude `art-src/*` and `*.psd` with the export filter so masters never ship.
- Template: [[Template - Godot 4 Project]]. Walkthrough: [[Build a Small Game Start to Finish in Godot]].

## Unity 6: enforce import settings with an AssetPostprocessor

```csharp
// Assets/Editor/ImportRules.cs — not run, check before use.
using UnityEditor;
using UnityEngine;

public sealed class ImportRules : AssetPostprocessor
{
    void OnPreprocessTexture()
    {
        var ti = (TextureImporter)assetImporter;
        if (assetPath.StartsWith("Assets/Art/UI/"))
        {
            ti.textureType = TextureImporterType.Sprite;
            ti.mipmapEnabled = false;
            ti.alphaIsTransparency = true;
            ti.maxTextureSize = 1024;
            ti.textureCompression = TextureImporterCompression.CompressedHQ;
        }
        else if (assetPath.Contains("_normal"))
        {
            ti.textureType = TextureImporterType.NormalMap;
        }
    }

    void OnPreprocessAudio()
    {
        var ai = (AudioImporter)assetImporter;
        var s = ai.defaultSampleSettings;
        bool isMusic = assetPath.Contains("/Music/");
        s.loadType = isMusic ? AudioClipLoadType.Streaming : AudioClipLoadType.DecompressOnLoad;
        s.compressionFormat = AudioCompressionFormat.Vorbis;
        s.quality = isMusic ? 0.6f : 0.7f;
        ai.defaultSampleSettings = s;
        ai.forceToMono = !isMusic;
    }

    void OnPreprocessModel()
    {
        var mi = (ModelImporter)assetImporter;
        mi.globalScale = 1f;
        mi.bakeAxisConversion = true;   // Blender FBX: fixes the -90° X rotation
        mi.materialImportMode = ModelImporterMaterialImportMode.None; // assign URP materials yourself
    }
}
```

- Unity 6 also has **Presets** (`.preset` assets + Preset Manager filters) for the same job without code; the postprocessor wins when rules depend on folder or name.
- Template: [[Template - Unity 6 Project]]. Engine notes: [[Unity 6 Crash Course]].

## Roblox: sprite-sheet lookup module (Luau, not run — check before use)

```lua
--!strict
-- ReplicatedStorage/Shared/IconSheet.luau — generated from the packer's JSON by a build script
export type Cell = { image: string, offset: Vector2, size: Vector2 }

local SHEET = "rbxassetid://0000000000" -- replaced by Asphalt codegen
local CELL = 128

local NAMES = { "coin", "gem", "shop", "settings", "close", "lock" }

local cells: { [string]: Cell } = {}
for i, name in NAMES do
	local index = i - 1
	cells[name] = {
		image = SHEET,
		offset = Vector2.new((index % 8) * CELL, math.floor(index / 8) * CELL),
		size = Vector2.new(CELL, CELL),
	}
end

local IconSheet = {}

function IconSheet.apply(label: ImageLabel | ImageButton, name: string)
	local cell = cells[name]
	assert(cell, `Unknown icon {name}`)
	label.Image = cell.image
	label.ImageRectOffset = cell.offset
	label.ImageRectSize = cell.size
end

return IconSheet
```

- Pre-load the sheet once with `ContentProvider:PreloadAsync({ sheetLabel })` during the loading screen so icons don't pop in.
- Studio-side tooling and keys: [[Roblox Dev Tooling]]. UI building: [[UI Development]].

## Electron: icons and assets with electron-builder (not run — check before use)

```json
{
  "build": {
    "appId": "com.example.focustimer",
    "directories": { "buildResources": "build" },
    "files": ["dist/**", "!**/*.map", "!art-src/**"],
    "extraResources": [{ "from": "assets/sounds", "to": "sounds" }],
    "win": { "icon": "build/icon.ico" },
    "mac": { "icon": "build/icon.icns" },
    "linux": { "icon": "build/icons" }
  }
}
```

- Files in `extraResources` live outside the ASAR at `process.resourcesPath`; read them with `path.join(process.resourcesPath, "sounds", "done.ogg")`.
- Make the `.icns` on macOS with `iconutil` from an `.iconset`, or let electron-builder generate it from a 1024 PNG.
- Template: [[Template - Electron App]].

## Asset decision table (if X then Y)

| If… | Then… |
|---|---|
| The icon is one colour and must follow light/dark theme | Vector (XAML geometry, SVG `currentColor`, white PNG + tint on Roblox) |
| The icon is multi-colour illustration | PNG/WebP at 2× (or SVG on web) — no tinting |
| The text needs to scale smoothly in a game (big titles, zooming) | Godot MSDF font / Unity TMP SDF |
| Users type their own text (names, chat) | Dynamic font with fallbacks (Noto families) |
| The sound plays often and must start instantly | WAV (Godot) / Decompress On Load (Unity) / preloaded Sound (Roblox) |
| The sound is long music | OGG streaming |
| A 3D model goes to web or Godot | GLB |
| A 3D model goes to Roblox or Unity | FBX (Roblox also accepts glTF in the 3D Importer — **unverified** 2026 status) |
| The asset set is large and optional (DLC, skins) | Unity Addressables / Godot PCK patches / web lazy loading |
| Many small images on Roblox | Sprite sheet + `ImageRectOffset` |

## Second worked example — asset pipeline for a 2D Godot platformer shipping on Steam and itch.io

1. **Sources:** Kenney pixel packs (CC0), own character sprites in Aseprite, music from a composer under a written licence, SFX from Sonniss GDC bundle (royalty-free licence) — each logged in `CREDITS.md` with date and licence ([[Free Game Assets & Licences]]).
2. **Masters:** `.aseprite`, `.wav`, `.kra` in `art-src/` tracked by Git LFS.
3. **Export:** Aseprite CLI `aseprite -b art-src/player.aseprite --sheet assets/player.png --data assets/player.json --format json-array --sheet-pack` (not run — check before use); ffmpeg turns WAV music into OGG (`-q:a 6`), SFX stay WAV.
4. **Godot import:** default texture filter Nearest; textures Lossless; SFX WAV with no loop; music OGG with Loop on; fonts as pixel `FontFile` with antialiasing off and hinting none.
5. **Animation:** a small `@tool` script reads the Aseprite JSON and builds `SpriteFrames` (or use a maintained Aseprite importer plugin — check its licence).
6. **Budget check:** PCK under 150 MB; music the largest item; drop unused Kenney tiles with the export filter.
7. **Credits:** in-game Credits scene + `THIRD-PARTY-NOTICES.txt` in the build folder; Steam store page credits the composer.
8. **Verify:** run at 1×, 2× and 3× integer window scale, Steam Deck resolution 1280×800, and a 4K monitor; pixel art stays crisp (enable integer scaling via `display/window/stretch/scale_mode = "integer"`).

## Common AI mistakes in asset pipelines

| Mistake | Fix |
|---|---|
| Writing `pack://application:,,,/Fonts/Inter.ttf` (file name) for WPF fonts | Use `/Fonts/#Inter` — the internal family name |
| Importing the whole icon package (`import * as Icons from "lucide-react"`) | Named imports only |
| Suggesting custom `.ttf` uploads on Roblox | Not supported; use Roblox fonts or image text |
| Using `.blend` files directly in Unity builds | Export FBX/glTF; Unity needs Blender installed to read `.blend` and CI usually lacks it |
| Committing Godot `.godot/` or Unity `Library/` | Ignore them; commit `.import` and `.meta` files instead |
| Forgetting `.meta` files when moving Unity assets outside the editor | Move inside Unity, or move `.meta` alongside to keep references |
| One 4096×4096 PNG for every UI icon on mobile | Sprite atlas with sensible max size; check memory in the profiler |
| Generating `.ico` with only a 256 layer | Include 16–48 hand-tuned layers |

## Worked example — icons and fonts for a focus-timer app (WinUI 3 + tray)

Product: a paid WinUI 3 focus timer (Pomodoro-style) with a tray icon, sold as MSIX and as an unpackaged Velopack install.

**1. Choose sources and check licences**
- UI icons: **Fluent System Icons** (MIT) for the settings pages — they match Windows 11. Licence: MIT, so copy `LICENSE` text into `THIRD-PARTY-NOTICES.txt`; no on-screen credit.
- Built-in glyphs via `SymbolThemeFontFamily` for back/settings/close — the Segoe Fluent Icons font ships with Windows, so it is used by name and **never copied** into the package.
- App/tray icon: drawn in Figma as own work (a stylised stopwatch ring), on a 24 px grid for the small sizes and a 1024 master for large sizes.
- Brand font for headings: **Inter** (SIL OFL 1.1) — embedding allowed; ship `OFL.txt`. Body text stays Segoe UI Variable (system).
- Record all three in `CREDITS.md` the same day (2026-11-28).

**2. Export from Figma**
- Frames `icon-16`, `icon-20`, `icon-24`, `icon-32`, `icon-48`, `icon-1024`, each drawn separately for the small sizes (hinted by hand) → PNG export at 1×.
- Variants: `tray-on-dark`, `tray-on-light`, `tray-paused` at 16/20/24/32.
- Fluent System Icons needed: copy only the 8 SVGs used into `/assets/icons/` (don't vendor the whole repo).

**3. Build the files**
- `.ico` per variant: first make the 256 layer from the master (`magick icon-1024.png -resize 256x256 icon-256.png`), then combine it with the hand-drawn small layers: `magick icon-16.png icon-20.png icon-24.png icon-32.png icon-48.png icon-256.png app.ico` (not run — check before use).
- MSIX visual assets: Visual Studio Asset Generator from `icon-1024.png`, then replace the generated `Square44x44Logo.targetsize-16*.png` and `-24` files with the hand-drawn ones.
- Inter: use `InterVariable.ttf` only (one file covers weights 100–900), placed in `Assets/Fonts/`.

**4. Wire into WinUI**
- Font: `<FontFamily x:Key="BrandFont">ms-appx:///Assets/Fonts/InterVariable.ttf#Inter</FontFamily>` in `App.xaml` (family name after `#` must match the font's internal name; check in Windows' font viewer).
- Icons: Fluent SVGs as `ImageIcon` + `SvgImageSource`, or convert to `PathIcon Data=` for theme tinting with `Foreground`.
- Tray: H.NotifyIcon (or WinForms `NotifyIcon`) with the right `.ico` for the current taskbar theme; swap on theme change.

**5. Verify**
- 100%, 125%, 150%, 200% display scaling: tray icon crisp at every step, Start menu and taskbar icons unplated, Settings › Apps shows the right logo.
- Run the Windows App Certification Kit on the MSIX.
- About page lists Inter (OFL) and Fluent System Icons (MIT) and opens `THIRD-PARTY-NOTICES.txt`.

## Pitfalls
- **Blurry icons** from non-integer scaling or 1× rasters on high-DPI screens — use vectors or 2× assets, and `UseLayoutRounding="True"` in WPF.
- **WPF font not applied** because the family name after the hash doesn't match the font's internal name (check in Windows Font viewer).
- **Missing MSIX scale assets** → Windows shows a generic icon in Start or the taskbar.
- **Importing a whole icon library** into an Electron bundle (no tree-shaking) — adds megabytes.
- **Roblox uploads of near-duplicates** waste the moderation queue; dedupe and use sprite sheets.
- **Godot SVG imported at Scale 1** then scaled up in UI → fuzzy.
- **Unity TMP font asset without fallbacks** — players' names in other scripts show as squares.
- **Credits drift** — add to `CREDITS.md` in the same commit that adds the file.
- **Tray icon downsampled from 256 px** — mushy at 16 px. Hand-draw the small layers.
- **Plated taskbar icon** — missing `altform-unplated` assets puts your icon on a coloured square in the taskbar.
- **Bundling Segoe Fluent Icons** into an Electron or cross-platform build — not licensed for redistribution; use Fluent System Icons (MIT).
- **Rotated sprites in a Roblox sheet** — `ImageRectOffset` can't rotate them back; turn rotation off in the packer.

## FAQ

**SVG or PNG for WPF icons?** Neither directly: convert to XAML `Geometry` (filled paths) for crisp, theme-tintable icons. Use SharpVectors only when you need full SVG features.

**Can I put a Google Font in my MSIX?** Yes, OFL and Apache fonts allow embedding; include the licence text. See [[Fonts & Typography]].

**What is the smallest set of `.ico` layers?** 16, 20, 24, 32, 48 and 256. Add 40 and 64 if you care about every DPI step.

**How do I get Roblox asset IDs into code without copy-paste?** Use Asphalt or Tarmac: they upload, wait for moderation, and write a Luau module mapping file paths to `rbxassetid://` IDs.

**Should Roblox UI icons be coloured or white?** White on transparent, tinted with `ImageColor3`, unless the icon is multi-colour art. One upload then serves every colour variant.

**OGG or MP3 for Roblox?** Both are accepted; OGG is usually smaller at the same quality. Keep WAV masters in `/art-src`.

**Do I need Git LFS?** For `.psd`, `.blend`, `.wav`, `.fbx` masters, yes — otherwise the repo grows by every revision of every binary.

**Can users extract my bundled fonts and sounds?** Yes, from any app or game. Licences like OFL, CC0 and marketplace licences allow shipping embedded files; they forbid offering them as standalone downloads.

**Should exports be committed or built in CI?** Small projects: commit exports (simple, reproducible builds without Inkscape/ffmpeg on the runner). Larger teams: build in CI from LFS masters and cache. Either way, never hand-edit an export.

**Which Unity version for a new project in 2026-12?** Unity 6.3 LTS (released 2025-12-04, two years of support) unless a platform SDK pins an older one. Check the LTS list before starting ([[Unity 6 Crash Course]]).

**Which Godot version?** The current stable 4.x (4.6.x maintenance releases at 2026-12; 4.7 in beta). Re-save scenes after upgrading to 4.6 — it adds unique node IDs to scene files.

**Do I commit Godot `.import` files and Unity `.meta` files?** Yes. They hold the import settings and GUIDs; losing them breaks references and resets settings.

## Unverified / changes fast
- Roblox image upload max resolution; Unity Vector Graphics package status; MSIX asset generator minimum source size.
- Roblox custom font upload (not supported per DevForum threads, no official 2026 change found); Roblox 3D Importer glTF support.
- Godot `.import` parameter key names in the tool script; Aseprite CLI flags; electron-builder `linux.icon` folder form.
- Unity 6.3 LTS is current LTS as of 2026-12 (Unity 6.4+ are Supported/Update releases) — check before pinning.
- Size budgets are rules of thumb.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — WPF/WinUI apps whose `Assets/` folders and manifests show these pipelines in practice.
- [[Reference Repos - Roblox and Luau]] — Rojo/Asphalt-style projects with asset ID modules.
- [[Reference Repos - Godot, Unity and Indie Games]] — import settings in real engine projects.
- [[Official Documentation Directory]] — Microsoft Learn, Godot and Unity doc entry points.
- Microsoft Learn — app icons and logos: https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icons
- Roblox texture specifications: https://create.roblox.com/docs/art/modeling/texture-specifications
- Fluent System Icons (MIT): https://github.com/microsoft/fluentui-system-icons

## Sources
- Roblox texture specifications (1024 cap wording, upload formats): https://create.roblox.com/docs/art/modeling/texture-specifications (re-checked 2026-11-28)
- Fluent System Icons packages: https://github.com/microsoft/fluentui-system-icons (fetched 2026-11)
- Roblox audio assets limits: https://create.roblox.com/docs/en-us/audio/assets (2026-11)
- Roblox external tools (Tarmac): https://create.roblox.com/docs/projects/external-tools
- WPF pack URIs, WinUI `FontIcon`/`SvgImageSource`/`ImageIcon`, MSIX visual assets, LottieGen, Godot import docs, Unity TMP docs, ImageMagick/ffmpeg/Inkscape CLI: from knowledge of the official docs, not re-checked 2026-11 (https://learn.microsoft.com/windows/apps/ , https://docs.godotengine.org , https://docs.unity3d.com)

- Unity 6.3 LTS availability (2025-12-04, two-year support): https://unity.com/blog/unity-6-3-lts-is-now-available (searched 2026-12-01)
- Godot 4.6 release notes (unique node IDs; 4.6.3 maintenance): https://godotengine.org/releases/4.6/ , https://godotengine.org/article/maintenance-release-godot-4-6-3/ (searched 2026-12-01)
- Roblox custom fonts status (DevForum feature-request threads): https://devforum.roblox.com/t/request-for-multilingual-font-support-in-roblox/3262360 , https://devforum.roblox.com/t/fonts-in-creator-marketplace-81-new-fonts/2164977 (searched 2026-12-01)
- sharp: https://sharp.pixelplumbing.com ; SVGO: https://github.com/svg/svgo ; Unity AssetPostprocessor: https://docs.unity3d.com/ScriptReference/AssetPostprocessor.html ; electron-builder icons: https://www.electron.build/icons (from knowledge, 2026-12)

## Related
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]] · [[Template - Electron App]] · [[Template - Roblox Rojo Project]] · [[Web Performance and Core Web Vitals]]
- [[Icon Libraries]] · [[Fonts & Typography]] · [[Colour & Palette Tools]] · [[Sound Effects and Music Sources and Licences]]
- [[3D Modelling & Blender for Roblox]] · [[Free Game Assets & Licences]] · [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]
- [[Modern Windows Look and Fluent Design]] · [[Desktop Starter Template]] · [[Packaging and Installers]] · [[Performance and App Size]]
- [[Game UI Implementation in Engines]] · [[UI Development]] · [[Roblox Dev Tooling]] · [[Tools & Assets MOC]]
- [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]] — versioning art sources, locking and LFS quotas (added 2026-12-01)
- [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]] — which GPU format each texture role gets per platform (added 2026-12-01)
