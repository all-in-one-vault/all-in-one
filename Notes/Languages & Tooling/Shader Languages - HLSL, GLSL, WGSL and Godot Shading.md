---
created: 2026-11-28
updated: 2026-12-01
tags: [software, languages, shaders, hlsl, glsl, wgsl, godot, gpu, gamedev]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "The four shader languages a solo dev meets (HLSL for DirectX/Unity/Unreal, GLSL for OpenGL/Vulkan, WGSL for WebGPU, Godot's shading language) side by side: pipeline stages, a syntax and built-ins translation table, the same shader in each, resource binding, compiling and translating with DXC, glslang, SPIRV-Cross, naga and Slang, debugging with RenderDoc and PIX, and the errors that catch everyone, with November 2026 versions."
use-when: ["writing or porting a shader between engines or APIs", "reading a Shadertoy or tutorial shader written in a different language", "compiling HLSL to SPIR-V or WGSL to SPIR-V", "debugging a shader that renders black, pink or stretched", "picking a shader language for a DirectX overlay, a WebGPU tool or a Godot game"]
stack: [hlsl, glsl, wgsl, godot-shading, slang, spirv, directx12, vulkan, webgpu, godot, unity]
level: advanced
verified: 2026-11-28
---

# Shader Languages - HLSL, GLSL, WGSL and Godot Shading

A shader is a small program that runs on the GPU, once per vertex, per pixel or per compute thread. The **ideas** (what a vertex shader does, how blending and lighting work) are in [[Shaders and VFX Basics]]. This note is the **language** layer: how the same thing is written in HLSL, GLSL, WGSL and Godot, how to compile and translate between them, and how to debug them. Engine-specific shader graphs are out of scope except where they generate code.

> [!summary] TL;DR
> - **Which language is decided by the target:** DirectX 11/12, Unity and Unreal = **HLSL**; OpenGL and classic Vulkan = **GLSL**; WebGPU = **WGSL**; Godot = **Godot shading language** (GLSL ES 3.0-like); Metal = MSL. **Slang** (Khronos-hosted) compiles one source to all of them.
> - Biggest differences: type names (`float4` / `vec4` / `vec4f`), **matrix multiply order** (`mul(M, v)` vs `M * v`), how inputs and outputs are declared (semantics vs `in`/`out` vs `@location`), and how resources are bound (`register(t0)` vs `layout(binding = 0)` vs `@group(0) @binding(0)`).
> - **Compilers:** DXC for HLSL (DXIL for D3D12, `-spirv` for Vulkan), glslang/glslc for GLSL → SPIR-V, **SPIRV-Cross** for SPIR-V → GLSL/HLSL/MSL, **naga** or Tint for WGSL. Shader Model **6.9** is current; **SM 7** will move DirectX to SPIR-V but had not shipped as of the last report (2026-02).
> - **Debug** with **RenderDoc** (D3D11/12, Vulkan, OpenGL) or **PIX** (D3D12). First trick: write the value you're unsure about to the output colour.
> - WGSL is the strictest: **no implicit conversions**, and texture sampling inside non-uniform control flow is a compile error.

## Use this note when

- A tutorial is in GLSL and your engine wants HLSL (or the reverse).
- You're writing a DirectX overlay effect, a WebGPU visualiser or a Godot material.
- A shader compiles in one tool but not another.
- **Read instead:** [[Shaders and VFX Basics]] for concepts and VFX recipes; [[Game Maths Essentials]] for vectors and matrices; [[Performance and Profiling in Engines]] for GPU profiling; [[Godot 4 Crash Course]], [[Unity 6 Crash Course]], [[Unreal Engine 5 Overview]] for engine setup. Roblox has no custom shader language.

## Which language for which target

| Target | Language | Compiler path | Notes |
|---|---|---|---|
| Direct3D 12 | HLSL (SM 6.x) | DXC → DXIL | SM 6.9 with Agility SDK 1.619 and DXC 1.9.2602 |
| Direct3D 11 | HLSL (SM 5.0) | FXC (legacy, `d3dcompiler_47.dll`) | Fine for a simple overlay; no new features |
| Vulkan | GLSL or HLSL | glslang / DXC `-spirv` → SPIR-V | Khronos calls DXC the reference HLSL → SPIR-V compiler |
| OpenGL 3.3–4.6 | GLSL | Driver compiles at runtime (or SPIR-V on 4.6) | Driver differences are common |
| WebGPU (browser, wgpu, Dawn) | WGSL | Browser / naga / Tint | Strict validator; same code in Chrome, Edge, Firefox, Safari (**unverified** Safari/Firefox defaults in 2026) |
| WebGL 2 | GLSL ES 3.00 | Browser | Still the most compatible web option |
| Godot 4 | Godot shading language | Godot → GLSL/SPIR-V internally | Godot 4.7 (2026-06-18), 4.7.2 (2026-08-22) |
| Unity 6 | HLSL in ShaderLab, or Shader Graph | Unity's compiler | URP/HDRP macros wrap most built-ins |
| Unreal Engine 5 | HLSL (`.usf`/`.ush`), Material Editor | Engine | Custom nodes take HLSL snippets |
| Metal | MSL | Xcode | SPIRV-Cross can generate MSL |
| Many at once | **Slang** | `slangc` → DXIL, SPIR-V, MSL, WGSL, CUDA… | HLSL-like with modules and generics |

## Pipeline stages and names

| Stage | HLSL | GLSL | WGSL | Godot |
|---|---|---|---|---|
| Vertex | `VSMain` with `vs_6_x` profile | `.vert`, `main()` | `@vertex fn` | `void vertex()` |
| Pixel / fragment | `PSMain` with `ps_6_x` | `.frag` | `@fragment fn` | `void fragment()` |
| Compute | `[numthreads(8,8,1)]` + `cs_6_x` | `layout(local_size_x = 8, …) in;` in `.comp` | `@compute @workgroup_size(8, 8)` | `shader_type` compute via RenderingDevice (GLSL) |
| Geometry / tessellation | `gs_`, `hs_`, `ds_` | `.geom`, `.tesc`, `.tese` | Not in WebGPU | Not exposed |
| Mesh / amplification | `ms_6_5`, `as_6_5` | `GL_EXT_mesh_shader` | Not in WebGPU | Not exposed |
| Lighting hook | — | — | — | `void light()` |

## Syntax translation table

| Concept | HLSL | GLSL | WGSL | Godot |
|---|---|---|---|---|
| 4-float vector | `float4` | `vec4` | `vec4<f32>` / `vec4f` | `vec4` |
| Int vector | `int3` | `ivec3` | `vec3<i32>` / `vec3i` | `ivec3` |
| Matrix | `float4x4` | `mat4` | `mat4x4<f32>` / `mat4x4f` | `mat4` |
| Matrix × vector | `mul(M, v)` (row/column layout matters) | `M * v` | `M * v` | `M * v` |
| Constructor | `float4(v.xyz, 1.0)` | `vec4(v.xyz, 1.0)` | `vec4f(v.xyz, 1.0)` | `vec4(v.xyz, 1.0)` |
| Splat | `float3(0.5, 0.5, 0.5)` or `(float3)0.5` | `vec3(0.5)` | `vec3f(0.5)` | `vec3(0.5)` |
| Linear interpolate | `lerp(a, b, t)` | `mix(a, b, t)` | `mix(a, b, t)` | `mix(a, b, t)` |
| Fraction | `frac(x)` | `fract(x)` | `fract(x)` | `fract(x)` |
| Clamp 0–1 | `saturate(x)` | `clamp(x, 0.0, 1.0)` | `saturate(x)` / `clamp` | `clamp(x, 0.0, 1.0)` |
| Two-arg arctangent | `atan2(y, x)` | `atan(y, x)` | `atan2(y, x)` | `atan(y, x)` |
| Modulo (float) | `fmod(x, y)` (sign of x) | `mod(x, y)` (sign of y) | `x % y` (sign of x) | `mod(x, y)` |
| Screen-space derivative | `ddx(v)`, `ddy(v)` | `dFdx(v)`, `dFdy(v)` | `dpdx(v)`, `dpdy(v)` | `dFdx(v)`, `dFdy(v)` |
| Sample a texture | `tex.Sample(samp, uv)` | `texture(sampler2D, uv)` | `textureSample(tex, samp, uv)` | `texture(TEXTURE, UV)` |
| Sample at mip level | `tex.SampleLevel(samp, uv, lod)` | `textureLod(s, uv, lod)` | `textureSampleLevel(t, s, uv, lod)` | `textureLod(s, uv, lod)` |
| Kill pixel | `discard;` / `clip(x)` | `discard;` | `discard;` | `discard;` |
| Constants block | `cbuffer Params : register(b0) { … }` | `layout(std140, binding = 0) uniform Params { … };` | `@group(0) @binding(0) var<uniform> params: Params;` | `uniform float strength;` |
| Vertex output position | `float4 pos : SV_Position` | `gl_Position = …` | `@builtin(position) pos: vec4f` | `POSITION` (rare) or `VERTEX` |
| Pixel output | `float4 main(…) : SV_Target` | `layout(location = 0) out vec4 outColor;` | `@location(0) vec4f` return | `COLOR` (2D) / `ALBEDO` (3D) |
| Pixel coordinate | `SV_Position` in PS | `gl_FragCoord` | `@builtin(position)` in fragment | `FRAGCOORD` |
| Loop | `[unroll] for (…)` | `for (…)` | `for (var i = 0; i < n; i++)` | `for (…)` |
| Comments, preprocessor | `//`, `#define`, `#include` | `//`, `#define`, `#version` required | `//`, **no preprocessor** | `//`, `#define`, `#include` (shader includes) |
| Implicit int→float | Yes (warning) | In some versions | **No**: write `f32(i)` | Mostly no |

## The same effect in each language

A tinted, vignetted full-screen texture: the kind of post effect an overlay or game uses. Vertex shaders are omitted where the engine supplies one.

Not run — check before use.
```hlsl
// tint.hlsl  (D3D12, compile: dxc -T ps_6_6 -E PSMain tint.hlsl -Fo tint.cso)
cbuffer Params : register(b0)
{
    float4 Tint;        // rgb tint, a = strength
    float  Vignette;    // 0..1
    float3 _pad;        // keep 16-byte alignment explicit
};

Texture2D    SceneTex : register(t0);
SamplerState LinearSamp : register(s0);

struct PSIn
{
    float4 pos : SV_Position;
    float2 uv  : TEXCOORD0;
};

float4 PSMain(PSIn i) : SV_Target
{
    float4 c = SceneTex.Sample(LinearSamp, i.uv);
    c.rgb = lerp(c.rgb, c.rgb * Tint.rgb, Tint.a);
    float d = distance(i.uv, float2(0.5, 0.5));
    c.rgb *= 1.0 - Vignette * smoothstep(0.3, 0.75, d);
    return c;
}
```

Not run — check before use.
```glsl
// tint.frag  (Vulkan, compile: glslc tint.frag -o tint.frag.spv)
#version 450
layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 outColor;

layout(set = 0, binding = 0) uniform sampler2D sceneTex;
layout(std140, set = 0, binding = 1) uniform Params {
    vec4  tint;      // rgb tint, a = strength
    float vignette;
} params;

void main() {
    vec4 c = texture(sceneTex, vUv);
    c.rgb = mix(c.rgb, c.rgb * params.tint.rgb, params.tint.a);
    float d = distance(vUv, vec2(0.5));
    c.rgb *= 1.0 - params.vignette * smoothstep(0.3, 0.75, d);
    outColor = c;
}
```

Not run — check before use. Includes a full-screen triangle vertex shader, since WebGPU has none built in.
```wgsl
// tint.wgsl  (WebGPU; validate: naga tint.wgsl)
struct Params {
  tint: vec4f,      // rgb tint, a = strength
  vignette: f32,
};

@group(0) @binding(0) var sceneTex: texture_2d<f32>;
@group(0) @binding(1) var linearSamp: sampler;
@group(0) @binding(2) var<uniform> params: Params;

struct VsOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vs(@builtin(vertex_index) i: u32) -> VsOut {
  // one triangle that covers the screen
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VsOut;
  o.pos = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(p.x, 1.0 - p.y);
  return o;
}

@fragment
fn fs(in: VsOut) -> @location(0) vec4f {
  var c = textureSample(sceneTex, linearSamp, in.uv);
  let tinted = mix(c.rgb, c.rgb * params.tint.rgb, params.tint.a);
  let d = distance(in.uv, vec2f(0.5));
  let v = 1.0 - params.vignette * smoothstep(0.3, 0.75, d);
  return vec4f(tinted * v, c.a);
}
```

Not run — check before use. Godot 4 `canvas_item` shader for a full-screen ColorRect over the game.
```glsl
// tint.gdshader
shader_type canvas_item;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform vec4 tint : source_color = vec4(1.0, 0.85, 0.7, 1.0);
uniform float strength : hint_range(0.0, 1.0) = 0.5;
uniform float vignette : hint_range(0.0, 1.0) = 0.4;

void fragment() {
    vec4 c = texture(screen_tex, SCREEN_UV);
    c.rgb = mix(c.rgb, c.rgb * tint.rgb, strength);
    float d = distance(SCREEN_UV, vec2(0.5));
    c.rgb *= 1.0 - vignette * smoothstep(0.3, 0.75, d);
    COLOR = c;
}
```

Godot notes: `shader_type` is `canvas_item` (2D/UI), `spatial` (3D), `particles`, `sky` or `fog`. Uniform hints (`source_color`, `hint_range`, `hint_screen_texture`) control the inspector and colour space. Built-ins are UPPERCASE (`UV`, `TIME`, `VERTEX`, `NORMAL`, `ALBEDO`, `ROUGHNESS`). Godot's docs describe the language as similar to GLSL ES 3.0, with most types and functions supported.

## Resource binding and memory layout

| Topic | HLSL | GLSL (Vulkan) | WGSL |
|---|---|---|---|
| Slot syntax | `register(t0, space1)` | `layout(set = 1, binding = 0)` | `@group(1) @binding(0)` |
| Constant buffer layout | 16-byte rows; a `float3` followed by a `float` packs into one row | `std140`: `vec3` aligned like `vec4`, arrays padded to 16 bytes | Like std140 for uniforms (vec3 align 16) |
| Storage buffer | `StructuredBuffer<T>`, `RWStructuredBuffer<T>` | `layout(std430) buffer` | `var<storage, read_write>` |
| CPU side (C#) | `[StructLayout(LayoutKind.Sequential, Pack = 16)]` plus explicit padding fields | Same rules | Same |

**Rule:** never put a `float3`/`vec3` in a constant buffer without thinking about padding. Use `float4` and ignore `.w`, or add an explicit pad field on both sides. Mismatched layouts give garbage values with no error.

## Compiling and translating

| Tool | From → to | Typical command |
|---|---|---|
| **DXC** (`dxc.exe`, Windows SDK or GitHub releases) | HLSL → DXIL (D3D12) or SPIR-V | `dxc -T ps_6_6 -E PSMain -Fo out.cso -Zi -Qembed_debug in.hlsl` |
| DXC for Vulkan | HLSL → SPIR-V | `dxc -spirv -T ps_6_0 -E PSMain -fspv-target-env=vulkan1.3 -Fo out.spv in.hlsl` |
| FXC (`fxc.exe`, legacy) | HLSL SM ≤ 5.1 → DXBC | `fxc /T ps_5_0 /E PSMain /Fo out.cso in.hlsl` |
| **glslang** (`glslangValidator`) | GLSL/ESSL → SPIR-V, or validate | `glslangValidator -V tint.frag -o tint.frag.spv` |
| **glslc** (shaderc, ships with the Vulkan SDK) | GLSL → SPIR-V | `glslc -O tint.frag -o tint.frag.spv` |
| **SPIRV-Cross** | SPIR-V → GLSL, HLSL, MSL | `spirv-cross tint.frag.spv --hlsl --shader-model 60 --output tint.hlsl` |
| spirv-val / spirv-opt / spirv-dis (SPIRV-Tools) | Validate, optimise, disassemble SPIR-V | `spirv-val tint.frag.spv` |
| **naga** (`cargo install naga-cli`) | WGSL ↔ SPIR-V, GLSL, HLSL, MSL | `naga tint.wgsl tint.spv` (output format from extension) |
| Tint (Dawn) | WGSL ↔ SPIR-V, HLSL, MSL | Used inside Chrome; CLI from Dawn builds |
| **Slang** (`slangc`) | Slang/HLSL → DXIL, SPIR-V, MSL, WGSL, GLSL | `slangc tint.slang -target spirv -entry PSMain -stage fragment -o tint.spv` |

Not run — check before use. A PowerShell build step that compiles every HLSL file and fails the build on any error.
```powershell
# build-shaders.ps1
$ErrorActionPreference = 'Stop'
$dxc = (Get-Command dxc.exe -ErrorAction SilentlyContinue)?.Source
if (-not $dxc) { throw "dxc.exe not found; install the Windows SDK or a DXC release and add it to PATH" }

New-Item -ItemType Directory -Force -Path build\shaders | Out-Null
Get-ChildItem shaders -Filter *.ps.hlsl | ForEach-Object {
    $out = Join-Path build\shaders ($_.BaseName + '.cso')
    & $dxc -T ps_6_6 -E PSMain -WX -Zi -Qembed_debug -Fo $out $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Shader failed: $($_.Name)" }
}
Get-ChildItem shaders -Filter *.vs.hlsl | ForEach-Object {
    $out = Join-Path build\shaders ($_.BaseName + '.cso')
    & $dxc -T vs_6_6 -E VSMain -WX -Zi -Qembed_debug -Fo $out $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Shader failed: $($_.Name)" }
}
```

That script uses `?.`, so it needs PowerShell 7 ([[Terminal and PowerShell Productivity]]). `-WX` treats warnings as errors, which catches implicit truncation early. Ship compiled `.cso` files with the app rather than compiling at runtime; it is faster and avoids shipping the compiler.

### State of the toolchain (checked 2026-11-28)

- **Shader Model 6.9** is released (Agility SDK 1.619, DXC 1.9.2602.16). DXC 1.9.2607 also exists with SPIR-V backend work.
- Microsoft announced in 2024 that **Shader Model 7.0** will use **SPIR-V** as DirectX's interchange format; a 2026-02-26 report said SM 7 had not shipped. Plan for DXIL today.
- **SPIR-V 1.6 revision 7** was published 2026-03-12.
- **Slang** moved to Khronos governance in 2024; its roadmap mentions further Vulkan/SPIR-V and CUDA work from 2026-11 (**unverified** detail).

## Debugging shaders

| Tool | APIs | Use for |
|---|---|---|
| **RenderDoc** | D3D11, D3D12, Vulkan, OpenGL | Frame capture, see every draw, inspect textures and buffers, step through shader code (pixel/vertex debug) |
| **PIX on Windows** | D3D12 | Microsoft's D3D12 debugger and GPU profiler; shader debugging and timing |
| NVIDIA Nsight Graphics | D3D12, Vulkan, OpenGL | Deep GPU profiling on NVIDIA |
| AMD Radeon GPU Profiler / Analyzer | D3D12, Vulkan | Wavefront occupancy, ISA view (RGA compiles offline) |
| Intel GPA | D3D11/12, Vulkan | Frame analysis on Intel Arc and iGPUs |
| Xcode Metal debugger | Metal | iOS/macOS |
| Browser DevTools + `device.pushErrorScope()` / `getCompilationInfo()` | WebGPU | WGSL compile messages with line numbers |
| Godot shader editor | Godot | Live errors with line numbers; `TIME`-based tests |
| Shader Playground (shader-playground.timjones.io) | Many compilers | Compare DXC, glslang, naga, Slang output online |

**Debug-by-colour** works everywhere: `return float4(uv, 0, 1);` to check UVs, `return float4(normal * 0.5 + 0.5, 1);` for normals, `return isnan(x) ? float4(1,0,1,1) : …` for NaNs. Vulkan also has `debugPrintfEXT` through the validation layers.

For a D3D12 or Vulkan app, turn on the **debug layer / validation layers** in Debug builds. Most "it renders black" bugs are binding or state errors those layers report directly ([[Debugging Techniques]]).

## Common errors and fixes

| Error / symptom | Language | Cause | Fix |
|---|---|---|---|
| `error X3004: undeclared identifier 'mix'` | HLSL | GLSL function name | `lerp` (see the table) |
| `warning X3206: implicit truncation of vector type` | HLSL | Assigning `float4` to `float3` | Swizzle explicitly: `c.rgb` |
| `'texture' : no matching overloaded function found` | GLSL | Wrong sampler type or GLSL version (`texture2D` is old GLSL) | Use `texture()` with `#version 330`+ and the right `sampler2D` |
| `no matching overload for operator *` (f32 × i32) | WGSL | No implicit conversion | `f32(i) * x` |
| `'textureSample' must only be called from uniform control flow` | WGSL | Sampling inside a branch that varies per pixel | Sample before the `if`, or use `textureSampleLevel` |
| Geometry stretched, flipped or invisible | Any | Matrix order or row/column-major mismatch between CPU and shader | Transpose on upload, or swap `mul(M, v)` / `mul(v, M)`; be consistent with your maths library ([[Game Maths Essentials]]) |
| Colours washed out or too dark | Any | sRGB applied twice or not at all | Use sRGB texture/render-target formats, or convert once; in Godot mark colour uniforms `source_color` |
| Constant values look like garbage | HLSL/GLSL | Buffer layout mismatch (vec3 padding) | Use `float4`, add explicit pads, check with RenderDoc's buffer view |
| Upside-down image | Any | Different UV/clip-space Y conventions (D3D vs OpenGL vs Vulkan) | Flip `uv.y` or the projection once in one place |
| Pink / magenta material | Unity, Godot | Shader failed to compile | Read the console; Godot shows the line in the shader editor |
| `Varying … can't be assigned in 'fragment'` | Godot | Varyings are written in `vertex()` and read in `fragment()` | Move the write to `vertex()` |
| Works on NVIDIA, broken on AMD/Intel | GLSL | Driver accepted non-standard code | Validate with glslang; compile to SPIR-V offline |
| `X4000: use of potentially uninitialized variable` | HLSL | A branch leaves a variable unset | Initialise at declaration |
| Bind group / root signature mismatch at draw time | WGSL / HLSL | Shader's bindings differ from the pipeline layout | Match `@group/@binding` or registers; let the API auto-derive the layout while prototyping |
| `Buffer is bound with size 4 where the shader expects 16` (wording varies) | WGSL | Uniform buffer smaller than the struct's padded size | Round uniform buffers up to 16 bytes; pack scalars into a `vec4f` |
| `error: 'let' declarations are immutable` | WGSL | Assigning to a `let` | Use `var` for values you change |
| `D3D12 ERROR: … Root Signature doesn't match Pixel Shader` | HLSL / D3D12 | Shader uses a register the root signature doesn't declare | Add the slot to the root signature, or embed one with `[RootSignature(...)]` |

## Translation checklist (port one shader safely)

- [ ] Write down the inputs (textures, samplers, constants) and outputs before translating anything.
- [ ] Translate types and built-ins with the table above; search for `mul(`, `fmod`, `atan2`, `lerp`, `saturate`, `frac`, `ddx` specifically.
- [ ] Re-derive the constant-buffer layout on both sides (C# struct, shader struct); pack into `float4`/`vec4f`.
- [ ] Decide which colour space the maths runs in (linear or sRGB) and convert once.
- [ ] Check the UV origin (top-left in D3D/WebGPU texture coordinates, bottom-left in OpenGL).
- [ ] Validate offline: `dxc` for HLSL, `glslangValidator` for GLSL, `naga` for WGSL.
- [ ] Compare against the original with fixed test colours, not by eye on a game frame.

## Worked example

**Goal:** a Windows screenshot tool's editor has a "boost colours" slider with a live split preview ("before / after") on the captured image. The same filter ships as a colour-grading option in a Godot platformer and in a WebGPU demo on the tool's landing page, so one piece of maths has to give the same answer in three shader languages.

**Algorithm (a smart saturation boost, what photo editors call "vibrance"):** boost dull colours more than already-vivid ones, keep greys grey.

1. `luma = dot(rgb, (0.2126, 0.7152, 0.0722))` (Rec. 709 weights, meant for linear RGB).
2. `sat = max(r,g,b) - min(r,g,b)` (0 for grey, up to 1 for a pure primary).
3. `amount = boost * (1 - sat)` with `boost` in −1..1.
4. `out = luma + (rgb - luma) * (1 + amount)`, then clamp to 0..1.

### Step 1: check the maths before writing any shader

Ran with Python 3.15.0 on 2026-11-28 (output shown below the code) with earlier example names; only names changed since, so re-run before use.
```python
W = (0.2126, 0.7152, 0.0722)
def boost(c, v):
    l = sum(a * b for a, b in zip(c, W)); s = max(c) - min(c); amt = v * (1 - s)
    return tuple(round(min(1, max(0, l + (x - l) * (1 + amt))), 6) for x in c)
for c, v in [((0.5, 0.4, 0.3), 0.5), ((0.5, 0.5, 0.5), 0.8), ((1.0, 0.0, 0.0), 0.5), ((0.2, 0.6, 0.3), -1.0)]:
    print(c, v, boost(c, v))
# (0.5, 0.4, 0.3) 0.5 (0.534384, 0.394384, 0.254384)
# (0.5, 0.5, 0.5) 0.8 (0.5, 0.5, 0.5)
# (1.0, 0.0, 0.0) 0.5 (1, 0, 0)
# (0.2, 0.6, 0.3) -1.0 (0.37598, 0.53598, 0.41598)
```

These four rows are the golden values every port must reproduce (within about 1/255 after 8-bit output). Grey stays grey, a pure primary is unchanged, and a negative value desaturates.

### Step 2: HLSL for the D3D11 preview in the screenshot editor (WPF)

Not run — check before use. SM 5.0 so it works with FXC and D3D11 (`fxc /T ps_5_0 /E PSMain /Fo boost.cso boost.hlsl`).
```hlsl
// boost.hlsl
cbuffer BoostParams : register(b0)
{
    float4 Params;   // x = boost (-1..1), y = split position (0..1), zw unused
};

Texture2D    Shot : register(t0);   // screenshot, uploaded as an sRGB texture
SamplerState Samp : register(s0);

static const float3 Rec709 = float3(0.2126, 0.7152, 0.0722);

float3 ApplyBoost(float3 rgb, float boost)
{
    float luma   = dot(rgb, Rec709);
    float sat    = max(rgb.r, max(rgb.g, rgb.b)) - min(rgb.r, min(rgb.g, rgb.b));
    float amount = boost * (1.0 - sat);
    return saturate(luma + (rgb - luma) * (1.0 + amount));
}

float4 PSMain(float4 pos : SV_Position, float2 uv : TEXCOORD0) : SV_Target
{
    float4 c = Shot.Sample(Samp, uv);          // sRGB view → hardware returns linear
    if (uv.x > Params.y)                       // right of the split line = "after"
        c.rgb = ApplyBoost(c.rgb, Params.x);
    return c;                                  // sRGB render target re-encodes
}
```

The matching C# constant buffer (16 bytes, one `float4`, so no padding traps):

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, Pack = 16)]
public struct BoostParams
{
    public float Boost;      // maps to Params.x
    public float Split;      // Params.y
    public float Unused0;    // Params.z
    public float Unused1;    // Params.w
}
// Size check worth keeping in a unit test:
// Assert.Equal(16, Marshal.SizeOf<BoostParams>());
```

The `if` on `uv.x` is fine here: it branches on a value that is the same for big screen regions, so divergence is limited to the split line.

### Step 3: port to WGSL for the landing-page demo

Not run — check before use. Validate with `naga boost.wgsl`.
```wgsl
// boost.wgsl (fragment only; reuse the full-screen triangle vertex shader from tint.wgsl above)
struct BoostParams {
  params: vec4f,   // x = boost, y = split
};

@group(0) @binding(0) var shot: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> u: BoostParams;

const REC709 = vec3f(0.2126, 0.7152, 0.0722);

fn apply_boost(rgb: vec3f, boost: f32) -> vec3f {
  let luma = dot(rgb, REC709);
  let sat = max(rgb.r, max(rgb.g, rgb.b)) - min(rgb.r, min(rgb.g, rgb.b));
  let amount = boost * (1.0 - sat);
  return saturate(vec3f(luma) + (rgb - vec3f(luma)) * (1.0 + amount));
}

@fragment
fn fs(@builtin(position) pos: vec4f, @location(0) uv: vec2f) -> @location(0) vec4f {
  // sample first: textureSample is not allowed inside non-uniform control flow
  let c = textureSample(shot, samp, uv);
  let after = apply_boost(c.rgb, u.params.x);
  let rgb = select(c.rgb, after, uv.x > u.params.y);
  return vec4f(rgb, c.a);
}
```

What changed in the port, and why:

| HLSL | WGSL | Reason |
|---|---|---|
| `float3`, `float4` | `vec3f`, `vec4f` | Type names |
| `luma + (rgb - luma)` (scalar promoted) | `vec3f(luma) + (rgb - vec3f(luma))` | Being explicit avoids relying on scalar-vector promotion rules while porting |
| `if (...) c.rgb = …` after sampling | `select(a, b, cond)` | Keeps sampling in uniform control flow and avoids a branch |
| `static const float3` | `const REC709 = vec3f(...)` | Module-scope constant syntax |
| `register(b0)` | `@group(0) @binding(2)` | Binding model; the JS side must create a 16-byte uniform buffer |

On the page, create the texture with format `rgba8unorm-srgb` so sampling returns linear values like the D3D version, and the canvas format from `navigator.gpu.getPreferredCanvasFormat()`. If the canvas isn't sRGB, results will look slightly different from the desktop editor (**unverified** per browser).

### Step 4: port to Godot for the platformer's colour-grading option

Not run — check before use. Godot 4 `canvas_item` on a full-screen ColorRect.
```glsl
// boost.gdshader
shader_type canvas_item;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float boost : hint_range(-1.0, 1.0) = 0.5;
uniform float split : hint_range(0.0, 1.0) = 0.5;

const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);

vec3 apply_boost(vec3 rgb, float v) {
    float luma = dot(rgb, REC709);
    float sat = max(rgb.r, max(rgb.g, rgb.b)) - min(rgb.r, min(rgb.g, rgb.b));
    float amount = v * (1.0 - sat);
    return clamp(vec3(luma) + (rgb - vec3(luma)) * (1.0 + amount), 0.0, 1.0);
}

void fragment() {
    vec4 c = texture(screen_tex, SCREEN_UV);
    vec3 after = apply_boost(c.rgb, boost);
    COLOR = vec4(mix(c.rgb, after, step(split, SCREEN_UV.x)), c.a);
}
```

Godot's 2D renderer works in sRGB space unless HDR 2D is turned on, so the luma weights are applied to sRGB values here and the result differs slightly from the linear D3D version (**unverified** for Godot 4.7 defaults; check the "HDR 2D" project setting). For a preview this is acceptable; for matching numbers, convert to linear first.

### Step 5: verify every port against the golden values

Render a 4×1 test texture with the four input colours from Step 1 (as 8-bit: 128/102/77, 128/128/128, 255/0/0, 51/153/77 with a linear upload), read the output back (RenderDoc pixel history for D3D, `copyTextureToBuffer` for WebGPU, `get_image()` on a SubViewport texture in Godot), and compare with the Python output. A difference over 2/255 means a port bug (usually colour space or a swapped `mix` argument).

## What great looks like

A shader is ready to ship when:

- [ ] It **compiles with zero warnings** on every target backend (DXC `-WX`, `naga`/Tint validation, Godot's editor output, Unity's console for every platform you build).
- [ ] **Golden values** exist: a handful of fixed inputs with expected output colours, checked after every port or optimisation (see the worked example).
- [ ] Colour maths happens in **linear space**, textures that hold colour are sampled as sRGB, data textures (normals, masks, noise) are linear.
- [ ] Division, `normalize`, `pow` and `sqrt` are guarded against zero and negative inputs (`max(x, 1e-5)`, `saturate`).
- [ ] Per-material values live in one constant buffer/uniform block (needed for Unity's SRP Batcher; good practice everywhere), and binding slots are documented next to the CPU code that fills them.
- [ ] It was **measured** on the weakest target (integrated GPU, mid-range phone) with RenderDoc/PIX/Xcode GPU tools, not just on the development GPU.
- [ ] Shaders are **precompiled** where the platform allows, and variant/keyword counts are kept small.
- [ ] The licence of any borrowed code (Shadertoy, blog posts) allows commercial use.

## Idiomatic vs AI-typical shader code

Assistants mix shader dialects and engine versions. Typical slips:

| AI-typical | Idiomatic | Where |
|---|---|---|
| `gl_FragColor = ...;`, `texture2D(...)`, `varying` | `out vec4 fragColor;`, `texture(...)`, `in`/`out` | GLSL 3.30+/ES 3.0 (and Godot) |
| `uniform vec4 tint : hint_color;` | `uniform vec4 tint : source_color;` | Godot 4 (the hint was renamed) |
| `texture(SCREEN_TEXTURE, SCREEN_UV)` | `uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;` then `texture(screen_tex, SCREEN_UV)` | Godot 4 removed the built-in `SCREEN_TEXTURE` |
| `CGPROGRAM` + `UnityCG.cginc` in a URP project | `HLSLPROGRAM` + URP `Core.hlsl`, `TEXTURE2D`/`SAMPLER` macros, `CBUFFER_START(UnityPerMaterial)` | Unity URP/HDRP |
| `if (mask < threshold) discard;` duplicated in many branches | `clip(mask - threshold);` (HLSL) once, early | HLSL |
| `pow(x, 2.2)` on possibly negative `x` | `pow(max(x, 0.0), 2.2)` or `x * x` for squares | All (negative base is undefined) |
| `normalize(v)` on a vector that can be zero | `v * rsqrt(max(dot(v, v), 1e-8))` | All (NaN otherwise) |
| `float a = 1;` in WGSL | `let a: f32 = 1.0;` (or `1f`) | WGSL has no implicit conversions |
| Big `if/else` chains per material type in one shader | Separate shaders or a small number of keywords/variants | GPUs execute both sides of divergent branches |
| Sampling inside a non-uniform branch | Sample before the branch, then `select`/`lerp` | Required in WGSL; avoids derivative artefacts elsewhere |
| `#version 300 es` missing in WebGL2 GLSL | First line `#version 300 es` + `precision highp float;` | WebGL2 |

## Common AI mistakes with shader tooling

| Mistake | Fix |
|---|---|
| Using FXC (`fxc.exe`, SM 5.x) for new D3D12 work | DXC (`dxc -T ps_6_6 -E main`) |
| Expecting Godot 3 tutorials (`hint_color`, `SCREEN_TEXTURE`, `DEPTH_TEXTURE`) to work in Godot 4 | Use the Godot 4 hints (`source_color`, `hint_screen_texture`, `hint_depth_texture`) |
| Built-in pipeline surface shaders (`#pragma surface`) in URP | Write URP HLSL passes or use Shader Graph |
| Matrix uploads without matching the layout (row- vs column-major) | Transpose on the CPU or declare `row_major`/`column_major` explicitly; test with a non-symmetric matrix |
| WGSL uniform struct with a `vec3<f32>` followed by a scalar assumed tightly packed | `vec3` aligns to 16 bytes; add explicit padding and check with naga's layout errors |
| Hot-path `discard` on mobile tile-based GPUs | Prefer alpha blending or opaque geometry; `discard` disables early-Z on many mobile GPUs |

## Second worked example - a dissolve effect for a mobile indie game in Unity URP

**Goal:** enemies in a mobile indie game dissolve when defeated: a noise texture decides which pixels vanish first, and a thin glowing edge follows the burn line. Must be SRP-Batcher compatible, cheap on mid-range phones, and driven by one material property animated from C#. This rotates away from the screenshot-editor colour example above. Engine choice context: [[Game Engine Picker]]; VFX basics: [[Shaders and VFX Basics]].

Not run — check before use. Include paths and macro names are from URP 14–17 era knowledge; check against your URP version.

```hlsl
// Dissolve.shader
Shader "Game/Dissolve"
{
    Properties
    {
        _BaseMap ("Albedo", 2D) = "white" {}
        _NoiseMap ("Noise", 2D) = "gray" {}
        [HDR] _EdgeColor ("Edge Colour", Color) = (4, 1.5, 0.3, 1)
        _Amount ("Dissolve Amount", Range(0, 1)) = 0
        _EdgeWidth ("Edge Width", Range(0, 0.2)) = 0.05
    }
    SubShader
    {
        Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" "RenderPipeline"="UniversalPipeline" }
        Pass
        {
            Name "ForwardUnlit"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            TEXTURE2D(_BaseMap);  SAMPLER(sampler_BaseMap);
            TEXTURE2D(_NoiseMap); SAMPLER(sampler_NoiseMap);

            // Every per-material property in one CBUFFER = SRP Batcher compatible
            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                float4 _NoiseMap_ST;
                half4  _EdgeColor;
                half   _Amount;
                half   _EdgeWidth;
            CBUFFER_END

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct Varyings   { float4 positionHCS : SV_POSITION; float2 uv : TEXCOORD0; float2 noiseUV : TEXCOORD1; };

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionHCS = TransformObjectToHClip(v.positionOS.xyz);
                o.uv      = TRANSFORM_TEX(v.uv, _BaseMap);
                o.noiseUV = TRANSFORM_TEX(v.uv, _NoiseMap);
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                half noise = SAMPLE_TEXTURE2D(_NoiseMap, sampler_NoiseMap, i.noiseUV).r;
                half cut = noise - _Amount;
                clip(cut);                                          // pixels below the threshold vanish

                half4 albedo = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv);
                half edge = 1.0h - smoothstep(0.0h, _EdgeWidth, cut);   // 1 at the burn line, 0 inside
                edge *= step(0.001h, _Amount);                     // no glow before the dissolve starts
                return half4(lerp(albedo.rgb, _EdgeColor.rgb, edge), 1.0h);
            }
            ENDHLSL
        }
    }
}
```

```csharp
// DissolveOnDeath.cs — animate one property; MaterialPropertyBlock keeps batching and avoids material copies
using System.Collections;
using UnityEngine;

public sealed class DissolveOnDeath : MonoBehaviour
{
    static readonly int AmountId = Shader.PropertyToID("_Amount");
    [SerializeField] Renderer target;
    [SerializeField] float duration = 0.8f;
    MaterialPropertyBlock _mpb;

    void Awake() => _mpb = new MaterialPropertyBlock();

    public IEnumerator Play()
    {
        for (float t = 0; t < duration; t += Time.deltaTime)
        {
            target.GetPropertyBlock(_mpb);
            _mpb.SetFloat(AmountId, t / duration);
            target.SetPropertyBlock(_mpb);
            yield return null;
        }
        gameObject.SetActive(false);
    }
}
```

Caveat on that last choice: `MaterialPropertyBlock` breaks SRP Batcher batching for that renderer (it falls back to a normal draw), which is fine for a few dying enemies at once. For dozens simultaneously, give each dying enemy an instanced material from a pool instead (**unverified** current URP behaviour — check the Frame Debugger, which shows why draws weren't batched).

Golden checks before shipping: `_Amount = 0` looks identical to the plain albedo with no glow; `_Amount = 1` hides everything (noise texture must not contain pure white, or a few pixels survive — clamp the noise to 0.99 or set `_Amount` slightly above 1); the edge stays visible at the lowest render scale on the weakest target phone. On tile-based mobile GPUs `clip` costs early-Z, so keep dissolving objects few and short-lived.

## Pitfalls

- **Porting by find-and-replace.** Matrix order, `fmod` vs `mod` sign rules, and Y-flip conventions change results silently. Test with a known image.
- **Assuming precision.** Mobile GLSL ES `mediump` can be 16-bit; WebGL on phones shows banding. Use `highp` for positions and UV maths.
- **Branching on per-pixel values for performance.** GPUs run pixels in groups; divergent branches run both sides. Profile before optimising.
- **Runtime shader compilation in a shipped Windows app.** Causes hitches and needs the compiler DLL. Precompile.
- **Copying Shadertoy code into a paid product without checking its licence.** Many are CC BY-NC-SA ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
- **Overlays injecting shaders into games.** Hooking another game's D3D device can trigger anti-cheat; draw in your own window instead ([[Overlays, FPS Counters and Anti-Cheat Safety]], [[Crosshair Overlay Without Injection]]).
- **Doing colour maths in the wrong space.** Luma weights and blending assume linear RGB. Use sRGB texture formats so the hardware converts, or convert once by hand.
- **No golden values.** Without fixed input/output colours, a port "looks about right" and ships with a swapped argument. Keep a tiny test table like the worked example.
- **Godot 3 or Unity built-in-pipeline shader syntax** copied into Godot 4 or URP projects. Check the engine version of every snippet.
- **`pow`/`normalize`/division on values that can be zero or negative.** Guard them, or NaNs spread across the frame.
- **WGSL uniform structs with `vec3` fields assumed packed.** Pad explicitly to 16-byte alignment.

## FAQ

**Which shader language should I learn first?**
HLSL. It covers DirectX overlays, Unity and Unreal, and translates to SPIR-V with DXC. Godot's language and GLSL are close enough to pick up from the translation table; learn WGSL when you build something for WebGPU.

**Can a shader change the colour of the whole Windows desktop or a game?**
Not from your own app without hooking or a full-screen capture-and-redraw. Desktop-wide colour changes go through the GPU driver or gamma ramps (see [[Windows Display Settings Cookbook]] and [[Display Colour and Vibrance APIs]] if that is what you are building); shaders are for your own windows, games and previews.

**Is Slang worth adopting for a solo project?**
Only if you ship the same shaders to at least two backends (for example D3D12 and WebGPU). For one target, the native language and its usual compiler are simpler to debug.

**Why is my WGSL shader rejected when the same GLSL works?**
WGSL has no implicit conversions, no preprocessor, and uniformity rules for sampling and derivatives. Cast with `f32()`, move `textureSample` out of branches, and use `select` instead of `if` where possible.

**Should I compile shaders at build time or at runtime?**
Build time for desktop apps (`.cso` or `.spv` files shipped with the app). Browsers and Godot compile at runtime by design; keep WebGPU pipeline creation off the first frame to avoid a stall.

**How do I see what a shader actually outputs?**
Capture a frame in RenderDoc or PIX and use pixel history, or write intermediate values to the output colour. In WebGPU, call `getCompilationInfo()` on the shader module for errors with line numbers.

**Does Roblox support custom shaders?**
No. Effects there come from materials, `SurfaceAppearance`, post-processing objects and particles ([[Shaders and VFX Basics]]).

**Can I reuse a Shadertoy shader in a paid app?**
Only if its licence allows it. The default on Shadertoy is often CC BY-NC-SA, which bans commercial use; ask the author or rewrite it from the idea ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
**How do I make a Unity URP shader work with the SRP Batcher?**
Put every per-material property in one `CBUFFER_START(UnityPerMaterial)` block (same order in every pass) and textures outside it. The Frame Debugger shows whether draws were batched and why not.

**Why does a Godot 3 shader fail in Godot 4?**
Renamed hints and removed built-ins: `hint_color` → `source_color`, `SCREEN_TEXTURE`/`DEPTH_TEXTURE` → declared uniforms with `hint_screen_texture`/`hint_depth_texture`. Godot's upgrade tool converts some, not all.

## Unverified / changes fast

- Shader Model 7 / DirectX SPIR-V release timing; DXC flag names in the newest releases (`-fspv-target-env` values).
- WebGPU default-on status in Firefox and Safari in late 2026.
- Godot 4.7/4.8 shading-language additions (none found in release summaries); Godot compute shaders are GLSL through RenderingDevice, not `shader_type compute` (check docs).
- Slang CLI flags and roadmap dates; naga-cli output-format inference.
- Godot 4.7's default 2D colour space for `hint_screen_texture` (assumed sRGB unless HDR 2D is on) and the exact WebGPU uniform-size error wording.
- Added 2026-12-01: URP include path and macro names for the current URP major, `MaterialPropertyBlock` vs SRP Batcher behaviour in the latest URP, and the Godot 4.8 status (beta 4 on 2026-11-18 per secondary reports; stable expected Q4 2026, not confirmed) are **unverified**.

## Real-world references

- [[Reference Repos - Godot, Unity and Indie Games]]: open-source Godot and Unity projects with real shader code to read.
- [[Template - Godot 4 Project]]: where `.gdshader` files and test scenes go in a Godot repo.
- [[Official Documentation Directory]]: engine and graphics-API doc entry points.
- [[Reading List - Books for App and Game Developers]]: game-development books that cover rendering basics.
- HLSL reference (Microsoft Learn): https://learn.microsoft.com/windows/win32/direct3dhlsl
- WGSL specification (W3C): https://www.w3.org/TR/WGSL/
- Godot shading language docs: https://docs.godotengine.org

## Sources

- https://devblogs.microsoft.com/directx/directx-adopting-spir-v/ — SM 7 will adopt SPIR-V (2024-09-19) (search result 2026-11)
- https://phoronix.com/news/dx-shader-compiler-better-vlk — SM 7 not released as of 2026-02-26; DXC SPIR-V backend updates (search result 2026-11)
- https://github.com/microsoft/DirectXShaderCompiler/releases/tag/v1.9.2607 — DXC 1.9.2607 (search result 2026-11)
- https://www.khronos.org/spirv/ — DXC as reference HLSL → SPIR-V compiler; SPIR-V 1.6 rev 7 (2026-03-12) (search result 2026-11)
- https://phoronix.com/news/godot-4.7-released and https://godotengine.org/releases/4.7/ — Godot 4.7 (2026-06-18) (search result 2026-11)
- https://docs.godotengine.org/en/4.7/tutorials/shaders/shader_reference/shading_language.html — Godot shading language is GLSL ES 3.0-like (search result 2026-11)
- https://www.w3.org/TR/WGSL/ — WGSL spec, uniformity rules (from knowledge, **unverified** this month)
- https://github.com/KhronosGroup/SPIRV-Cross and https://github.com/gfx-rs/wgpu (naga) — translators (from knowledge)
- https://docs.unity3d.com/Manual/SRPBatcher.html — SRP Batcher compatibility rules (doc home, not re-fetched 2026-12-01)
- https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/shading_language.html — Godot 4 uniform hints (doc home, not re-fetched 2026-12-01)
- https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/ — Godot 4.8 beta 4 (search result 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Shaders and VFX Basics]]
- [[Game Maths Essentials]]
- [[Game Engine Picker]]
- [[Godot 4 Crash Course]]
- [[Unity 6 Crash Course]]
- [[Unreal Engine 5 Overview]]
- [[Performance and Profiling in Engines]]
- [[C++ for Apps - CMake, vcpkg and When to Use It]]
- [[WebAssembly for App Developers]]
- [[HDR, Monitors and Multi-Monitor]]
- [[Game Engine Picker]]
- [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] — compute shaders and GPU compute APIs
