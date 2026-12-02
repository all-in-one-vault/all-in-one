---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, algorithms, images, audio, media, colour, dithering, hashing, fft, loudness]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "13 media algorithms app and game developers actually need (sRGB/linear light, premultiplied alpha, resampling, colour quantisation, dithering, perceptual hashing incl. PDQ, BlurHash/ThumbHash placeholders, SSIM and pixel diffs, nine-slice and SDF scaling, FFT spectra, LUFS loudness, waveform peaks, onset detection), each with the paper, the library to use (licences checked 2026-12-01, including GPL/AGPL traps like libimagequant and dssim) and runnable-shape code."
use-when: ["resizing, compressing or palettising images in an app, bot or build pipeline", "detecting duplicate or near-duplicate images (screenshots, uploads, moderation)", "showing image placeholders while images load", "building an audio visualiser, waveform view, beat detection or loudness normalisation", "fixing dark fringes, banding or muddy colours in UI and game art"]
stack: [typescript, python, csharp, nodejs, web-audio, ffmpeg, sharp, pillow, numpy]
level: intermediate
---

# Algorithms for Images, Audio and Media

> [!summary] TL;DR
> - **Do maths in linear light, store in sRGB.** Averaging, blurring, resizing and blending sRGB values directly makes images darker and fringes dirty. Convert, compute, convert back. Use **premultiplied alpha** for any filtering or compositing.
> - **Resize with a library:** **sharp** (Apache-2.0, npm 0.35.6, built on libvips LGPL-2.1) in Node, **Pillow** 13 in Python, **ImageSharp** 4.1.4 in .NET (check its split licence). Lanczos3 for downscaling photos, nearest for pixel art.
> - **Duplicates:** **dHash/pHash** via `imagehash` (BSD-2-Clause) for screenshots and thumbnails; **PDQ** (Meta `ThreatExchange`, BSD) when matching against shared hash lists in trust and safety work. Compare with Hamming distance.
> - **Placeholders:** **BlurHash** (MIT) or **ThumbHash** (MIT, also encodes alpha and aspect ratio). Both repos are stable rather than active (last pushes 2024).
> - **Licence traps:** **libimagequant**/pngquant are **GPL-3.0-or-later** (commercial licence sold separately); **dssim** is **AGPL-3.0**; **aubio** and **bbc/audiowaveform** are **GPL-3.0**. Use permissive alternatives (`image-q` MIT, SSIM via scikit-image, `librosa` ISC) or the ideas only.
> - **Audio:** visualisers use an **FFT with a Hann window**; normalise to **LUFS** (ITU-R BS.1770 / EBU R128) with `ffmpeg loudnorm` or `ffmpeg-normalize` (MIT, 1.45.4); draw waveforms from **min/max peaks per pixel column**; detect beats with **spectral flux**.

## Use this note when
- An app, Discord bot, game or build script handles images or audio beyond "display this file".
- Images look darker or fringed after resizing; gradients band; GIFs look noisy.
- You need near-duplicate detection, placeholders, visual regression diffs, waveforms, visualisers, loudness matching or beat sync.

Read something else when:
- Image file formats, codecs and which to ship → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] and [[Data Formats and Serialisation Cheat Sheet]].
- Image *generation* with AI → [[Image Generation for App Assets and User Features]].
- Sound design and mixing in games → [[Audio in Games]] and [[Audio and Sound Design on Roblox]]; audio sources and loudness targets for assets → [[Sound Effects and Music Sources and Licences]].
- Text, search and diff algorithms → [[Algorithms for App Developers - Search, Text and Diff]]. Game maths → [[Algorithms for Games - Movement, Space and AI]].
- GPU-side image processing → [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] and [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]].

## How an AI should use this note
- **Use a library for production** (sharp, Pillow, ImageSharp, ffmpeg); use the code here to understand, test, or handle small cases (a single dithering pass, a hash).
- **Check the licence column** before adding a dependency; GPL/AGPL media libraries are common.
- **State colour space and alpha mode** in any image code you write (sRGB vs linear, straight vs premultiplied).
- **Cite** the paper or library in comments (e.g. `// Floyd–Steinberg 1976 error diffusion`).

## Contents
1. sRGB and linear light
2. Premultiplied alpha
3. Resampling (resizing)
4. Colour quantisation (palettes)
5. Dithering
6. Perceptual hashing and near-duplicates
7. Image placeholders: BlurHash and ThumbHash
8. Image comparison: PSNR, SSIM and pixel diffs
9. Nine-slice and signed distance fields
10. FFT and spectrum visualisers
11. Loudness: LUFS normalisation
12. Waveform peaks
13. Onset and beat detection

## Library and licence table (checked 2026-12-01)

| Library | Does | Licence | Activity | Paid-app safe? |
|---|---|---|---|---|
| `lovell/sharp` (npm 0.35.6) | Resize, convert, composite (Node) | Apache-2.0 (bundles libvips LGPL-2.1, dynamically linked) | 2026-12-01 | Yes, keep notices |
| `libvips/libvips` | Image processing core | LGPL-2.1 | 2026-11-30 | Yes if dynamically linked |
| Pillow (PyPI 13.0.0) | Python imaging | HPND (MIT-like, from knowledge) | active | Yes |
| SixLabors.ImageSharp (NuGet 4.1.4) | .NET imaging | Six Labors Split Licence (free for open source and small companies, paid above a revenue threshold — **unverified** 2026 terms) | active | Check terms |
| `ImageOptim/libimagequant` | Best-quality palette quantisation | **GPL-3.0-or-later** (+ original pngquant licence; commercial licence available) | 2026-06-21 | **No** without a commercial licence |
| `image-q` (npm 4.0.0) | Quantisation + dithering in JS | MIT | — | Yes |
| `JohannesBuchner/imagehash` (PyPI 4.3.2) | aHash, dHash, pHash, wHash, colour hash | BSD-2-Clause | 2026-11-25 | Yes |
| `meta/ThreatExchange` (was `facebook/ThreatExchange`) | PDQ image hash, TMK video hash, hash-matching tools | BSD (LICENSE) | 2026-11-19 | Yes |
| `woltapp/blurhash` (npm 2.0.5) | BlurHash encode/decode | MIT | 2024-07-08 | Yes |
| `evanw/thumbhash` (npm 0.1.1) | ThumbHash encode/decode | MIT | 2024-05-26 | Yes |
| `mozilla/mozjpeg` | Better JPEG encoding | IJG + BSD-style (libjpeg-turbo licences) | 2025-06-23 | Yes |
| `kornelski/dssim` | Perceptual image difference | **AGPL-3.0** | 2026-10-01 | **No** (unless AGPL-compliant) |
| `librosa/librosa` | Audio analysis (Python) | ISC | 2026-12-01 | Yes |
| `aubio/aubio` | Onset, pitch, beat (C) | **GPL-3.0** | 2026-04-10 | **No** for closed apps |
| `bbc/audiowaveform` | Waveform data generator (C++) | **GPL-3.0** | 2025-08-24 | Run as a separate tool, don't link |
| `slhck/ffmpeg-normalize` (PyPI 1.45.4) | EBU R128 normalisation via ffmpeg | MIT | 2026-11-29 | Yes (ffmpeg's own licence applies to the binary) |

Running a GPL **command-line tool** as a separate process (e.g. `pngquant` or `audiowaveform` in a build step) does not make your app GPL; linking or bundling its library into your distributed app does. When unsure, read [[Open Source, Closed Source and Licences]].

## 1. sRGB and linear light

**What it solves.** Screen pixel values (sRGB) are gamma-encoded: value 128 is not half as bright as 255 (it's about 22% of the light). Any operation that adds or averages light — resizing, blurring, blending, anti-aliasing, mixing colours — must happen in **linear** values or results come out too dark, especially at edges between bright and dark colours.

**The standard.** IEC 61966-2-1 (sRGB). Decode: `c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`. Encode is the inverse with threshold 0.0031308.

**When it matters vs not.**

| Operation | Needs linear? |
|---|---|
| Downscaling photos/thumbnails | Yes (sharp/libvips can do it; Pillow by default does not) |
| Alpha compositing UI over photos | Yes for accuracy; engines do it if the render target is sRGB-aware |
| Colour pickers, palette generation | Use a perceptual space (OKLab/OKLCH, see [[Colour & Palette Tools]]) |
| Pixel-art nearest-neighbour scaling | No (no blending happens) |
| Brightness/contrast sliders for users | Often done in sRGB on purpose (feels natural) |

**Code (TypeScript).** Not run — check before use.

```ts
// sRGB <-> linear (IEC 61966-2-1), values 0..1
export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toSrgb = (l: number) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);

// Correct 50/50 mix of two sRGB colours (0..255 each channel)
export function mixSrgb(a: [number, number, number], b: [number, number, number], t = 0.5) {
  return a.map((ca, i) => {
    const la = toLinear(ca / 255), lb = toLinear(b[i] / 255);
    return Math.round(toSrgb(la + (lb - la) * t) * 255);
  }) as [number, number, number];
}
// mixSrgb([255,0,0],[0,255,0]) -> about [188,188,0], not the muddy [128,128,0]
```

**Engines:** Unity (Linear colour space in Player settings), Godot 4 (renders in linear; textures marked sRGB are decoded), Roblox (handles internally), WPF (blends in sRGB; mostly fine for UI), CSS (`color-mix(in oklab, …)` or `in srgb-linear` for correct mixing).

## 2. Premultiplied alpha

**What it solves.** With straight (unassociated) alpha, a transparent pixel still has colour (often black). Filtering mixes that hidden colour into edges, giving dark halos around resized icons and sprites. Premultiplied alpha stores `rgb * a`, so transparent pixels contribute nothing.

**Source.** Porter & Duff, "Compositing Digital Images" (SIGGRAPH 1984).

**Rules.**
- Premultiply → filter/resize/blur/composite → un-premultiply only if the output format needs straight alpha (PNG stores straight alpha).
- Compositing "over" in premultiplied form: `out = src + dst * (1 - src.a)` for all four channels.
- Sprite halos in engines: enable "alpha is transparency"/edge padding (Unity), "Fix Alpha Border" (Godot import), or bleed colours into transparent pixels before export.

**Code (TypeScript, RGBA bytes).** Not run — check before use.

```ts
export function premultiply(px: Uint8ClampedArray) {
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3] / 255;
    px[i] = Math.round(px[i] * a); px[i + 1] = Math.round(px[i + 1] * a); px[i + 2] = Math.round(px[i + 2] * a);
  }
}
export function unpremultiply(px: Uint8ClampedArray) {
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3] / 255;
    if (a > 0) { px[i] = Math.min(255, Math.round(px[i] / a)); px[i + 1] = Math.min(255, Math.round(px[i + 1] / a)); px[i + 2] = Math.min(255, Math.round(px[i + 2] / a)); }
  }
}
```

Byte-precision premultiplication loses colour detail at low alpha; do heavy processing in float.

## 3. Resampling (resizing)

**What it solves.** Choosing which source pixels contribute to each output pixel.

| Filter | Look | Use for |
|---|---|---|
| Nearest neighbour | Blocky, exact | Pixel art at integer scales, masks, IDs |
| Bilinear | Soft | Real-time textures with mipmaps, quick previews |
| Bicubic (Catmull-Rom / Mitchell–Netravali 1988) | Sharper, slight ringing | General upscaling |
| Lanczos (a = 3) | Sharpest, can ring on hard edges | Downscaling photos and screenshots |
| Box / area averaging | Clean, no ringing | Big integer downscales (e.g. 4K → 1K), mipmaps |

**Key facts.**
- Downscaling with plain bilinear sampling (one sample per output pixel) **aliases** (moiré, shimmering text). Use a filter whose support scales with the reduction (libvips, Pillow `reduce`/`thumbnail`, ImageSharp) or mipmaps.
- Screenshots of UI text: downscale ≤ 2× with Lanczos, or keep 1:1 and crop.
- Upscaling beyond 2× needs AI super-resolution (Real-ESRGAN etc., see [[AI Tools for Devs & Artists]]) or stays blurry.

**Code (Node, sharp).** Not run — check before use (sharp 0.35).

```ts
import sharp from "sharp";

// Thumbnail with gamma-correct downscale, sRGB output, metadata stripped
await sharp("in.png")
  .gamma()                                  // linearise during resize (default 2.2 in/out)
  .resize({ width: 512, kernel: sharp.kernel.lanczos3, withoutEnlargement: true })
  .toColourspace("srgb")
  .webp({ quality: 82, effort: 5 })
  .toFile("thumb.webp");

// Pixel art: nearest, integer factor
await sharp("sprite.png").resize({ width: 64 * 4, kernel: sharp.kernel.nearest }).png().toFile("sprite@4x.png");
```

## 4. Colour quantisation (palettes)

**What it solves.** Reducing an image to N colours (GIF ≤ 256, PNG-8, retro palettes, smaller PNGs, theme colour extraction from album art).

**Algorithms.**
- **Median cut** — Heckbert, "Color Image Quantization for Frame Buffer Display" (SIGGRAPH 1982). Repeatedly split the box of colours along its longest axis at the median. Simple, decent.
- **Octree** — Gervautz & Purgathofer (1988). Insert colours into an 8-way tree by bits, merge leaves until N remain. Fast, low memory.
- **Wu's quantiser** — Xiaolin Wu (1991), variance-minimising boxes using cumulative moments. Good quality, fast.
- **k-means refinement** — run a few k-means iterations on any initial palette (in a perceptual space like OKLab) for better results. libimagequant combines median cut variants with k-means-like refinement and dithering.

**Use.** `image-q` (MIT) in JS; Pillow `Image.quantize(colors=N, method=Image.Quantize.MEDIANCUT|FASTOCTREE|LIBIMAGEQUANT)` (LIBIMAGEQUANT only if Pillow was built with it, and then GPL terms apply); `pngquant` CLI in a build step.

**Code (Python, median cut for palette extraction).** Not run — check before use.

```python
# median_cut.py — extract an N-colour palette (e.g. dominant colours for a theme)
from PIL import Image

def median_cut(path: str, n: int = 8) -> list[tuple[int, int, int]]:
    img = Image.open(path).convert("RGB")
    img.thumbnail((128, 128))                  # speed: palette from a small copy
    boxes = [list(img.getdata())]
    while len(boxes) < n:
        # split the box with the largest channel range
        def spread(b):
            return max(max(c[i] for c in b) - min(c[i] for c in b) for i in range(3))
        boxes.sort(key=spread, reverse=True)
        box = boxes.pop(0)
        if len(box) < 2:
            boxes.append(box); break
        ch = max(range(3), key=lambda i: max(c[i] for c in box) - min(c[i] for c in box))
        box.sort(key=lambda c: c[ch])
        mid = len(box) // 2
        boxes += [box[:mid], box[mid:]]
    # average each box (in sRGB here; linear averaging is more accurate, section 1)
    return [tuple(sum(c[i] for c in b) // len(b) for i in range(3)) for b in boxes]

if __name__ == "__main__":
    print(median_cut("cover.jpg", 6))
```

## 5. Dithering

**What it solves.** After quantisation, smooth gradients band. Dithering spreads the quantisation error as noise so the eye averages it back.

| Method | Source | Look | Use for |
|---|---|---|---|
| **Floyd–Steinberg** error diffusion | Floyd & Steinberg, 1976 | Organic noise | Photos to GIF/PNG-8, e-ink |
| **Ordered (Bayer matrix)** | Bayer, 1973 | Regular cross-hatch pattern | Retro/pixel aesthetics, shaders (stable across frames), animation (no "crawling") |
| **Blue-noise** threshold | Ulichney (1987/1993) and later blue-noise masks | Even, pleasant grain | Real-time banding fixes in shaders, gradients in games |
| **Atkinson** | Bill Atkinson (MacPaint era) | High contrast, loses 25% error | 1-bit art styles |

**Code (TypeScript, Floyd–Steinberg to any palette, on `ImageData`).** Not run — check before use.

```ts
type RGB = [number, number, number];

function nearest(pal: RGB[], r: number, g: number, b: number): RGB {
  let best = pal[0], bd = Infinity;
  for (const p of pal) {
    const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; // use OKLab distance for better results
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function floydSteinberg(img: ImageData, pal: RGB[]): ImageData {
  const { width: w, height: h } = img;
  const buf = Float32Array.from(img.data); // work in float to keep error precision
  const at = (x: number, y: number) => (y * w + x) * 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      const [r, g, b] = [buf[i], buf[i + 1], buf[i + 2]];
      const q = nearest(pal, r, g, b);
      buf[i] = q[0]; buf[i + 1] = q[1]; buf[i + 2] = q[2];
      const err = [r - q[0], g - q[1], b - q[2]];
      const spread = (dx: number, dy: number, f: number) => {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= w || ny >= h) return;
        const j = at(nx, ny);
        for (let c = 0; c < 3; c++) buf[j + c] += err[c] * f;
      };
      spread(1, 0, 7 / 16); spread(-1, 1, 3 / 16); spread(0, 1, 5 / 16); spread(1, 1, 1 / 16);
    }
  }
  const out = new ImageData(w, h);
  for (let k = 0; k < buf.length; k++) out.data[k] = Math.max(0, Math.min(255, Math.round(buf[k])));
  return out;
}
```

Bayer 4×4 threshold matrix for shaders: `[0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5] / 16 - 0.5`, added to the value before quantising.

## 6. Perceptual hashing and near-duplicates

**What it solves.** Detect the same image after resizing, recompression or small edits — for screenshot de-duplication, upload de-dup, "you already posted this" in a Discord bot, or matching against known-bad image lists in moderation.

| Hash | How | Robust to | Weak against |
|---|---|---|---|
| **aHash** (average) | 8×8 greyscale; bit = pixel > mean | Resize, slight colour change | Gamma changes, crops |
| **dHash** (difference) | 9×8 greyscale; bit = left pixel > right pixel | Resize, compression, brightness | Crops, rotation |
| **pHash** (DCT) | 32×32 greyscale → DCT → top-left 8×8 low frequencies vs median | Compression, small edits | Crops, rotation, mirroring |
| **PDQ** (Meta, 2019) | 256-bit DCT-based hash with quality score | Designed for trust-and-safety hash sharing | Large crops; flips need extra hashes (dihedral variants provided) |
| **Embeddings** (CLIP etc.) | Neural vector + cosine similarity | Semantic similarity ("same scene") | Cost; not exact duplicates |

**Distances.** Hamming distance between hashes: for 64-bit dHash/pHash, ≤ 5 usually means "same image", 6–10 "probably similar", > 10 different (tune on your data). PDQ suggests a distance threshold around 31 of 256 bits (**unverified** current recommendation; check the PDQ docs in ThreatExchange).

**Scaling up.** Store hashes as 64-bit integers; for millions, use a BK-tree or multi-index hashing (split the hash into 4×16-bit chunks; any match within distance ≤ 3 shares at least one exact chunk). Vector databases handle embeddings ([[RAG - Embeddings, Chunking and Vector Stores]]).

**Code (Python, dHash with Pillow).** Not run — check before use. Use `imagehash.dhash` (BSD-2) in production.

```python
from PIL import Image

def dhash(path: str, size: int = 8) -> int:
    img = Image.open(path).convert("L").resize((size + 1, size), Image.Resampling.LANCZOS)
    px = img.load()
    bits = 0
    for y in range(size):
        for x in range(size):
            bits = (bits << 1) | (1 if px[x, y] > px[x + 1, y] else 0)
    return bits

def hamming(a: int, b: int) -> int:
    return (a ^ b).bit_count()   # Python 3.10+

if __name__ == "__main__":
    a, b = dhash("shot1.png"), dhash("shot1_resized.jpg")
    print(f"{a:016x} {b:016x} distance={hamming(a, b)}")
```

**Moderation note:** matching against shared hash lists of illegal content (CSAM) is handled through specialised programmes (e.g. hash lists provided to platforms by child-safety organisations, or platform tools); small developers should use their platform's or a vendor's moderation APIs rather than building this themselves ([[AI Content Moderation Pipelines]]).

## 7. Image placeholders: BlurHash and ThumbHash

**What it solves.** Show a meaningful blurred preview before the image loads, from ~20–30 bytes stored next to the URL.

| | BlurHash | ThumbHash |
|---|---|---|
| Encodes | DCT components (e.g. 4×3) of colour, base83 string | DCT of luminance + chroma + **alpha**, plus **aspect ratio**, binary (~25 bytes) |
| Repo / licence | `woltapp/blurhash`, MIT (last push 2024-07-08) | `evanw/thumbhash`, MIT (last push 2024-05-26) |
| Pick when | Wide ecosystem support (many languages, CMSs) | Transparent images, better detail, aspect ratio known |

**Code (Node server encode + browser decode, BlurHash).** Not run — check before use.

```ts
// server: compute at upload time
import sharp from "sharp";
import { encode } from "blurhash";

export async function blurhashFor(file: Buffer): Promise<string> {
  const { data, info } = await sharp(file)
    .resize(32, 32, { fit: "inside" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return encode(new Uint8ClampedArray(data), info.width, info.height, 4, 3);
}

// client: paint into a tiny canvas, CSS scales it up with blur
import { decode } from "blurhash";
export function paintPlaceholder(canvas: HTMLCanvasElement, hash: string) {
  const w = 32, h = 32;
  const pixels = decode(hash, w, h);
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  img.data.set(pixels);
  ctx.putImageData(img, 0, 0);
}
```

Store the placeholder and image dimensions in your database so layout doesn't shift ([[Web Performance and Core Web Vitals]]).

## 8. Image comparison: PSNR, SSIM and pixel diffs

**What it solves.** Deciding if two images are "the same enough": visual regression tests, choosing a compression quality, detecting changed screens.

| Metric | Source | Meaning | Use |
|---|---|---|---|
| Exact / pixel count over threshold | — | How many pixels differ by more than X | Visual regression tests (Playwright `toHaveScreenshot` uses a pixelmatch-style diff) |
| **PSNR** | Classic signal metric | dB; higher = closer; > 40 dB ≈ invisible | Quick compression checks |
| **SSIM** | Wang, Bovik, Sheikh, Simoncelli, IEEE TIP 2004 | 0–1 structural similarity; closer to perception | Quality targets for encoders, "is this screen the same" |
| **Butteraugli / SSIMULACRA 2 / DSSIM** | Google / Cloudinary / Kornel | Perceptual distances | Encoder tuning (check licences: dssim is AGPL) |

Use `skimage.metrics.structural_similarity` (scikit-image, BSD) in Python; for UI tests use the test framework's built-in screenshot diff ([[End-to-End Web Testing with Playwright]], [[Snapshot Testing with Verify]]).

Tips: compare at the same scale and colour space; mask dynamic regions (clocks, avatars); set a small per-pixel threshold (anti-aliasing differs between GPUs).

## 9. Nine-slice and signed distance fields

**Nine-slice (9-patch).** Split a UI image into 3×3 regions; corners stay fixed, edges stretch in one axis, the centre stretches in both. Lets one small image make buttons and panels of any size without distorted corners.
- Roblox: `ImageLabel.ScaleType = Slice` with `SliceCenter` (a `Rect` in pixels) and `SliceScale`.
- CSS: `border-image: url(panel.png) 24 fill / 24px / 0 stretch;`.
- Unity: Sprite Editor borders + `Image.type = Sliced`. Godot: `NinePatchRect` / `StyleBoxTexture` margins.
- Aseprite stores 9-slice data in slices ([[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]]).

**Signed distance fields (SDF).** Store, per texel, the distance to the nearest edge of a shape instead of its colour. A shader thresholds at 0.5 with smoothstep, giving crisp edges at any scale plus cheap outlines, glows and shadows.
- Source: Chris Green, "Improved Alpha-Tested Magnification for Vector Textures and Special Effects" (Valve, SIGGRAPH 2007). **MSDF** (multi-channel SDF, Viktor Chlumský's thesis and `msdfgen`) keeps sharp corners.
- Used by TextMeshPro (Unity), Godot's MSDF font option, many game UI and icon systems.
- Shader core: `float a = smoothstep(0.5 - w, 0.5 + w, sdf)` with `w = fwidth(sdf)`; outline: second threshold at `0.5 - outlineWidth`.

## 10. FFT and spectrum visualisers

**What it solves.** Turning audio samples into frequency bins for visualisers, equalisers, pitch display and beat detection.

**Algorithm.** Cooley–Tukey FFT (Cooley & Tukey, 1965), O(n log n). Before transforming a frame, multiply it by a **window** (Hann is the default choice) to reduce spectral leakage. Bin `k` corresponds to `k * sampleRate / N` Hz. For one or a few frequencies (DTMF tones, a tuner on one note), the **Goertzel algorithm** is cheaper.

**Display tips.** Use magnitude in dB (`20*log10(mag)`), group bins into **logarithmic** bands (music is perceived logarithmically), smooth over time (attack fast, release slow), and limit to ~20 Hz–16 kHz.

**Code (browser, Web Audio API `AnalyserNode`, which runs a windowed FFT for you).** Not run — check before use.

```ts
export async function startVisualiser(audio: HTMLAudioElement, canvas: HTMLCanvasElement) {
  const ctx = new AudioContext();
  const src = ctx.createMediaElementSource(audio);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;                 // 1024 bins
  analyser.smoothingTimeConstant = 0.8;    // temporal smoothing
  src.connect(analyser).connect(ctx.destination);

  const bins = new Float32Array(analyser.frequencyBinCount);
  const g = canvas.getContext("2d")!;
  const BANDS = 48, fMin = 30, fMax = 16000;
  const nyquist = ctx.sampleRate / 2;

  const draw = () => {
    analyser.getFloatFrequencyData(bins);  // dB values, roughly -140..0
    g.clearRect(0, 0, canvas.width, canvas.height);
    const bw = canvas.width / BANDS;
    for (let b = 0; b < BANDS; b++) {
      // log-spaced band edges
      const f0 = fMin * (fMax / fMin) ** (b / BANDS), f1 = fMin * (fMax / fMin) ** ((b + 1) / BANDS);
      const i0 = Math.floor((f0 / nyquist) * bins.length), i1 = Math.max(i0 + 1, Math.floor((f1 / nyquist) * bins.length));
      let peak = -140;
      for (let i = i0; i < i1; i++) peak = Math.max(peak, bins[i]);
      const h = Math.max(0, (peak + 100) / 100) * canvas.height;  // map -100..0 dB
      g.fillRect(b * bw, canvas.height - h, bw - 2, h);
    }
    requestAnimationFrame(draw);
  };
  await ctx.resume();                       // must follow a user gesture
  draw();
}
```

Roblox's newer audio API includes an `AudioAnalyzer` with level and spectrum readings (**unverified** exact API names in 2026-12); Unity has `AudioSource.GetSpectrumData`; Godot has `AudioEffectSpectrumAnalyzer`.

## 11. Loudness: LUFS normalisation

**What it solves.** Making every sound, voice line or track play at a consistent perceived volume. Peak normalisation (max sample = 0 dBFS) doesn't do this; loudness normalisation does.

**Standards.** ITU-R BS.1770 (K-weighting filter + gated mean square → LUFS) and EBU R128 (broadcast target −23 LUFS integrated, −1 dBTP true peak). Streaming and game practice commonly uses around **−14 to −16 LUFS** for music and **−16 to −20 LUFS** for dialogue-heavy content (**unverified** per platform; check each platform's current loudness guidance).

**Use ffmpeg** (`loudnorm` filter implements EBU R128 with two-pass measurement) or `ffmpeg-normalize` (MIT).

Not run — check before use.

```bash
# Two-pass loudnorm: measure, then apply with measured values (linear mode)
ffmpeg -hide_banner -i in.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2> measure.txt
# read input_i, input_tp, input_lra, input_thresh, target_offset from measure.txt, then:
ffmpeg -i in.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-23.4:measured_TP=-4.1:measured_LRA=6.2:measured_thresh=-33.9:offset=0.3:linear=true" -ar 48000 out.wav

# Batch with ffmpeg-normalize (pip install ffmpeg-normalize)
ffmpeg-normalize sfx/*.wav -nt ebu -t -18 -tp -1.5 -c:a libvorbis -b:a 160k -ext ogg -of normalized/
```

Short SFX (< 1 s) have too little material for gated integrated loudness; use **peak or RMS** targets for them and loudness for music and dialogue. The audio spec sheet in [[Sound Effects and Music Sources and Licences]] has per-asset targets.

## 12. Waveform peaks

**What it solves.** Drawing an audio waveform (editors, voice notes, podcast players, rhythm-game charts) without loading millions of samples into the UI.

**Algorithm.** For each output pixel column, store the **min and max** sample in that time range (not the average, which hides transients). Precompute multiple zoom levels (like mipmaps). Draw a vertical line from min to max per column. RMS per column gives a second, softer layer.

**Code (TypeScript, from a decoded `AudioBuffer`).** Not run — check before use.

```ts
export function peaks(buffer: AudioBuffer, columns: number): Float32Array {
  const data = buffer.getChannelData(0);            // mix channels first for stereo if needed
  const out = new Float32Array(columns * 2);        // [min0, max0, min1, max1, ...]
  const step = data.length / columns;
  for (let c = 0; c < columns; c++) {
    const start = Math.floor(c * step), end = Math.min(data.length, Math.floor((c + 1) * step));
    let mn = 1, mx = -1;
    for (let i = start; i < end; i++) { const v = data[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    out[2 * c] = mn; out[2 * c + 1] = mx;
  }
  return out;
}
// Server-side for long files: generate peaks once (e.g. with ffmpeg or audiowaveform run as a separate process) and store JSON.
```

## 13. Onset and beat detection

**What it solves.** Finding when notes/hits start (onsets) and the tempo (beats) for rhythm games, beat-synced lights, auto-generated charts and music visualisers.

**Algorithms.**
- **Spectral flux** (Masri 1996; Bello et al., "A Tutorial on Onset Detection in Music Signals", IEEE TSAP 2005): sum of positive changes in magnitude spectrum between frames; peaks above an adaptive threshold are onsets.
- **Tempo/beat tracking:** autocorrelation of the onset strength envelope, then dynamic programming to place beats (Ellis, "Beat Tracking by Dynamic Programming", 2007 — used by librosa's `beat_track`).
- For rhythm games, **author charts by hand** and use detection only as a first draft; players notice drift of 20–30 ms.

**Code (Python, NumPy spectral flux).** Not run — check before use. Use `librosa.onset.onset_detect` (ISC) in production.

```python
import numpy as np

def onsets(samples: np.ndarray, sr: int, n_fft: int = 2048, hop: int = 512, k: float = 1.5):
    window = np.hanning(n_fft)
    frames = range(0, len(samples) - n_fft, hop)
    mags = np.array([np.abs(np.fft.rfft(samples[i:i + n_fft] * window)) for i in frames])
    mags = np.log1p(mags)                                   # compress dynamic range
    flux = np.maximum(0, np.diff(mags, axis=0)).sum(axis=1) # positive changes only
    # adaptive threshold: local median + k * local mean absolute deviation
    pad = 8
    times = []
    for i in range(pad, len(flux) - pad):
        local = flux[i - pad:i + pad + 1]
        thresh = np.median(local) + k * np.mean(np.abs(local - np.median(local)))
        if flux[i] > thresh and flux[i] == local.max():
            times.append((i + 1) * hop / sr)
    return times
```

## Decision guide

| If you need… | Use |
|---|---|
| Thumbnails in a web or bot backend | sharp (Lanczos3, gamma) → WebP/AVIF |
| Smallest PNGs in a closed app build | `oxipng`/`zopfli` lossless (**check licences**), or pngquant as a separate CLI step if GPL output tooling is acceptable |
| A GIF from screenshots | ffmpeg `palettegen`/`paletteuse` (per-clip palette + dithering), see [[Mockup, Screenshot and Trailer Tools]] |
| Duplicate screenshots in a capture tool | dHash 64-bit + Hamming ≤ 5 |
| Shared moderation hash lists | PDQ (ThreatExchange, BSD) or the platform's tools |
| Placeholders | BlurHash (wide support) or ThumbHash (alpha, aspect) |
| Visual regression tests | Framework screenshot diff with threshold and masks |
| Crisp scalable UI shapes/text in a game | SDF/MSDF |
| Audio visualiser | Web Audio `AnalyserNode` / engine spectrum API with log bands |
| Consistent voice/music loudness | Two-pass `loudnorm` or ffmpeg-normalize |
| Waveform UI | Precomputed min/max peaks at several zoom levels |
| Beat-synced effects | librosa beat tracking offline → store beat times; don't analyse live on low-end devices |

## What great looks like
- [ ] Colour space and alpha mode stated in code and tests; downscales gamma-correct.
- [ ] No dark halos around resized icons/sprites (premultiplied or edge-padded).
- [ ] Every media dependency's licence recorded; no GPL/AGPL library linked into a closed app.
- [ ] Hash thresholds tuned on a labelled sample of your own images, not copied.
- [ ] Placeholders + width/height stored so layouts don't shift.
- [ ] Audio assets normalised to documented targets; visualisers respect reduced-motion settings.
- [ ] Heavy processing off the UI thread (workers, background jobs, [[Background Jobs and Queues]]).

## Worked example: a Windows screenshot tool
**Project:** a tray screenshot tool with history, de-duplication and share links ([[Screen Capture and Recording Tools Build Guide]]).

1. **Capture → history:** each capture gets a 64-bit dHash; if the Hamming distance to the previous capture is ≤ 3, mark it as a duplicate and offer "replace".
2. **Thumbnails:** downscale with a gamma-correct Lanczos filter (ImageSharp after checking its licence tier, or Windows Imaging Component), cached as WebP.
3. **Share links:** upload a WebP/AVIF plus a ThumbHash; the share page shows the placeholder instantly.
4. **Annotate blur tool:** box blur repeated 3× (approximates Gaussian) in linear light so blurred text doesn't darken; for redaction, use solid fills, not blur ([[Metadata Stripping and Privacy Scrubber Build Guide]]).
5. **GIF export:** ffmpeg palettegen per clip with Bayer dithering for UI recordings (stable, no crawling noise).

## Second worked example: rhythm features in a Godot or Roblox game
**Project:** a casual rhythm mini-game with licensed music ([[Sound Effects and Music Sources and Licences]]).

1. **Offline analysis:** librosa (`beat_track`, `onset_detect`) runs in a build script and writes `song.beats.json` (beat times, onset strengths). No GPL tools linked.
2. **Chart authoring:** a designer edits the generated chart in a simple editor; auto-detected onsets are only suggestions.
3. **Loudness:** all songs normalised to the same integrated LUFS with ffmpeg-normalize, so difficulty isn't affected by volume.
4. **Runtime sync (Godot):** schedule notes from the audio playback position (`AudioStreamPlayer.get_playback_position()` + `AudioServer.get_time_since_last_mix()` − output latency) rather than frame time.
5. **Roblox:** beats stored in a ModuleScript; notes scheduled from `Sound.TimePosition`; a visual pulse from the analyser if available. Calibration screen lets players offset ±100 ms.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Averaging/blurring sRGB values directly | Linearise first (section 1) or use a library that does |
| Resizing straight-alpha sprites (dark edges) | Premultiply or bleed edge colours |
| Recommending pngquant/libimagequant as a library in a closed app | GPL; use as a separate tool, buy the licence, or use `image-q` |
| Suggesting dssim as a dependency | AGPL; use SSIM from scikit-image |
| Using MD5/SHA to find "similar" images | Cryptographic hashes change completely on any edit; use perceptual hashes |
| Peak-normalising dialogue and music | Loudness-normalise (LUFS) |
| Averaging samples for waveform columns | Min/max per column |
| Linear frequency bands in a music visualiser | Log-spaced bands |
| Running heavy FFT analysis every frame on mobile | Precompute offline; use built-in analysers |

## Pitfalls
- **Colour profiles:** images with embedded Display P3 or Adobe RGB profiles look wrong if the profile is dropped; convert to sRGB on ingest (`sharp().toColourspace("srgb")` with profile handling).
- **EXIF orientation:** phone photos display rotated if you ignore orientation; apply `rotate()` (sharp) / `ImageOps.exif_transpose` (Pillow) before hashing or resizing.
- **Decompression bombs:** tiny files that decode to giant images; set pixel limits (sharp `limitInputPixels`, Pillow `MAX_IMAGE_PIXELS`).
- **Audio contexts need a user gesture** in browsers; start on click.
- **Integer overflow and clipping** in DSP code: process in float, clamp at the end.

## FAQ
**Which hash for a Discord bot's "repost" detector?** dHash 64-bit stored per message, Hamming ≤ 5 within the same channel over 30 days. Cheap and robust to Discord's recompression.

**BlurHash or ThumbHash for a new app?** ThumbHash if images have transparency or varied aspect ratios; BlurHash if you need libraries in many languages.

**Do I need to understand FFT maths?** No. Use the platform analyser; know windows, bins, log bands and smoothing.

**What LUFS should game music be?** Pick a target (commonly around −16 LUFS for music, with SFX mixed relative to it), document it, and normalise everything to it; consistency matters more than the exact number.

## Unverified / changes fast
- ImageSharp's split-licence revenue threshold for 2026: **unverified**.
- PDQ recommended match threshold: **unverified**; read the ThreatExchange PDQ docs.
- Platform loudness targets (Spotify, YouTube, consoles): **unverified** for 2026; check each platform.
- Roblox `AudioAnalyzer` API names: **unverified**.
- Pillow licence (HPND) and scikit-image licence (BSD-3): from knowledge.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] and [[Reference Repos - Windows Desktop Apps]] — ShareX and other capture tools that implement thumbnails, GIF export and annotation.
- [[Talks, Courses and Channels Worth Your Time]] — graphics and audio talks.
- sharp docs: https://sharp.pixelplumbing.com · librosa docs: https://librosa.org/doc · Web Audio API (MDN): https://developer.mozilla.org/docs/Web/API/Web_Audio_API · ThreatExchange PDQ: https://github.com/meta/ThreatExchange

## Sources
- GitHub API and licence files, checked 2026-12-01: sharp (Apache-2.0), libvips (LGPL-2.1), libimagequant (`COPYRIGHT`: GPL-3.0-or-later with original pngquant licence), imagehash (BSD-2-Clause), ThreatExchange (BSD, repo now `meta/ThreatExchange`), BlurHash and ThumbHash (MIT, last pushes 2024), mozjpeg (`LICENSE.md`: IJG + BSD-style), dssim (AGPL-3.0), librosa (ISC), aubio and audiowaveform (GPL-3.0), ffmpeg-normalize (`LICENSE.md` MIT, `pyproject.toml` license = "MIT").
- Package registries, 2026-12-01: npm `sharp` 0.35.6, `blurhash` 2.0.5, `thumbhash` 0.1.1, `image-q` 4.0.0; PyPI `ImageHash` 4.3.2, `ffmpeg-normalize` 1.45.4, `pillow` 13.0.0; NuGet `SixLabors.ImageSharp` 4.1.4.
- Papers: Porter & Duff 1984 (compositing); Heckbert 1982 (median cut); Gervautz & Purgathofer 1988 (octree); Wu 1991 (quantiser); Floyd & Steinberg 1976 (error diffusion); Bayer 1973 (ordered dither); Wang et al. 2004 (SSIM); Green 2007 (SDF); Cooley & Tukey 1965 (FFT); Bello et al. 2005 (onset detection tutorial); Ellis 2007 (beat tracking); ITU-R BS.1770 and EBU R128 (loudness). Cited from knowledge; not re-fetched.
- Web Audio `AnalyserNode`, ffmpeg `loudnorm`, sharp API: documentation known up to 2026.

## Related
- [[Algorithms for App Developers - Search, Text and Diff]] · [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] · [[Algorithms for Games - Movement, Space and AI]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Sound Effects and Music Sources and Licences]] · [[Audio in Games]] · [[Colour & Palette Tools]]
- [[Screen Capture and Recording Tools Build Guide]] · [[File Utilities Build Guide]] · [[AI Content Moderation Pipelines]] · [[Web Performance and Core Web Vitals]]
- [[Reference Library MOC]]
