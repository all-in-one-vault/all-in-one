---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, shaders, vfx]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "GPU shaders and VFX for indies: the pipeline, Shader Graph / Visual Shader / Material Editor, reusable Godot shading language and Unity URP HLSL code (flash, dissolve, outline, sway, scroll, rim, toon, palette swap, screen effects), particle recipes with timing and count numbers, a damage vignette, VFX budgets per platform, post-processing, shader-compile stutter, a web hero-shader example, a quality bar and common AI mistakes."
use-when: ["writing a hit flash, dissolve, outline or toon shader", "choosing between node graphs and shader code", "building a satisfying hit or explosion effect with particles", "porting a Godot shader to Unity HLSL or the other way", "fixing shader compilation hitches or GPU overdraw"]
stack: [godot, unity, unreal, glsl, hlsl, shader-graph]
level: intermediate
verified: 2026-11-27
---

# Shaders and VFX Basics

Shaders are small programs that run on the GPU for every vertex or pixel. VFX is shaders + particles + timing. This note covers the mental model, node-based shader graphs, short shader code you will actually reuse (Godot shading language, GLSL-style, and HLSL), particles, post-processing and performance. For *why* effects feel good, see [[Game Feel and Juice]].

> [!summary] TL;DR
> - **Vertex shaders move geometry; fragment shaders colour pixels; uniforms are your knobs** (set from code or the material inspector).
> - **Start in node graphs** (Unity Shader Graph, Godot Visual Shader, Unreal Material Editor); drop to code for reusable tricks and loops.
> - Six effects cover most indie needs: **hit flash, dissolve, outline, scroll, rim/fresnel, toon ramp** (plus palette swap for pixel art). Code for each is below.
> - Good VFX = **3–5 short layers** (flash, sparks, smoke, ring) + screenshake + hit-stop + sound. Watch **overdraw**.
> - Plan for **shader-compile stutter**: Godot 4.5+ shader baker, Unity PSO tracing/warm-up, Unreal PSO caches.

## Use this note when
- You need a specific visual effect and want working shader code.
- You are learning shaders and want the concepts in the right order.
- Effects tank the frame rate or cause first-time hitches.
- Read instead: [[Performance and Profiling in Engines]] (GPU profiling), [[Game Feel and Juice]] (design side), [[Game Maths Essentials]] (dot products, lerp).

## 1. The pipeline in one minute

1. **Vertex shader**: runs per vertex. Moves vertices (wind sway, waves, squash) and passes data on.
2. **Rasteriser**: turns triangles into pixels (fragments), interpolating data such as UVs.
3. **Fragment / pixel shader**: runs per pixel. Decides the colour (texture lookup, tint, dissolve, outline).
4. **Post-processing**: full-screen passes (bloom, colour grading, vignette, chromatic aberration).

Key inputs: **UV** (0..1 texture coordinates), **TIME**, vertex **normal**, **uniforms** (parameters you set from code or the material inspector).

Mental rules:
- The fragment shader runs millions of times per frame: keep it cheap; avoid branches that differ per pixel where you can (use `step`, `mix`).
- Shaders can't "remember" between frames (no state) unless you render to a texture.
- Everything is colours and numbers 0..1. Debug by outputting values as colours (`COLOR = vec4(UV, 0.0, 1.0)`).

## 2. Node-based shader graphs

| Engine | Tool |
|---|---|
| Unity (URP/HDRP) | **Shader Graph** (also VFX Graph for GPU particles) |
| Godot | **Visual Shader** editor (or write code, below) |
| Unreal | **Material Editor** (node graph), Niagara for VFX; Substrate is the production material framework from 5.7 |

Start with graphs. They are faster to iterate and teach the same concepts. Move to code when a graph gets huge or you need loops.

Classic first graph (Unity Shader Graph, dissolve):
`Sample Texture 2D (noise)` → `Step` against a `Dissolve` float property → into **Alpha** with Alpha Clipping on. Add an `Edge` by stepping at `Dissolve + 0.05`, multiply by an HDR colour, and route into **Emission** for a glowing burn edge. Animate `Dissolve` 0 → 1 from C# with `material.SetFloat("_Dissolve", t)`.

More Shader Graph recipes:
- **Fresnel rim**: `Fresnel Effect` node (power 3) × HDR colour → Emission.
- **Scrolling water**: `Time` × speed → `Tiling And Offset` → `Sample Texture 2D`; add a second layer scrolling the other way and multiply.
- **Vertex sway**: `Position (Object)` + `Sine(Time + Position.x)` × strength × `UV.y` → Vertex Position.
- **Hit flash**: `Lerp(BaseColor, White, _Flash)`; drive `_Flash` with a `MaterialPropertyBlock` so instances don't share it.

Not run — check before use.

```csharp
// Per-renderer shader values without creating material copies (keeps batching friendlier)
static readonly int FlashId = Shader.PropertyToID("_Flash");
MaterialPropertyBlock mpb;
void SetFlash(Renderer r, float v)
{
    mpb ??= new MaterialPropertyBlock();
    r.GetPropertyBlock(mpb);
    mpb.SetFloat(FlashId, v);
    r.SetPropertyBlock(mpb);
}
```

(Note: in URP, MaterialPropertyBlocks disable the SRP Batcher for that renderer; for many objects consider per-instance data or accept the cost. **Unverified** exact batching interaction in Unity 6.5.)

## 3. Godot shader examples

Godot's language is GLSL-like. Declare `shader_type` (`canvas_item` for 2D/UI, `spatial` for 3D, plus `particles`, `sky`, `fog`), then write `vertex()` / `fragment()` (and `light()` for custom lighting).

**Hit flash (2D sprite)**

Not run — check before use.

```glsl
shader_type canvas_item;

uniform vec4 flash_color : source_color = vec4(1.0);
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

void fragment() {
    vec4 tex = texture(TEXTURE, UV);
    COLOR = vec4(mix(tex.rgb, flash_color.rgb, flash_amount), tex.a);
}
```

Not run — check before use.

```gdscript
# Trigger it on damage
func flash() -> void:
	var mat := $Sprite2D.material as ShaderMaterial
	mat.set_shader_parameter("flash_amount", 1.0)
	create_tween().tween_method(
		func(v): mat.set_shader_parameter("flash_amount", v), 1.0, 0.0, 0.12)
```

Tick *Resource → Local to Scene* on the material (or `duplicate()` it) so every enemy flashes on its own. Alternatively use `instance uniform float flash_amount;` (per-instance uniforms, 3D only in Godot 4, **unverified** for 2D) and `set_instance_shader_parameter()`.

**Dissolve (2D)**

Not run — check before use.

```glsl
shader_type canvas_item;

uniform sampler2D noise_tex;
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform vec4 edge_color : source_color = vec4(1.0, 0.5, 0.1, 1.0);
uniform float edge_width = 0.05;

void fragment() {
    vec4 tex = texture(TEXTURE, UV);
    float n = texture(noise_tex, UV).r;
    if (n < progress) discard;                       // burned away
    float edge = step(n, progress + edge_width);     // 1 near the burn line
    COLOR = vec4(mix(tex.rgb, edge_color.rgb, edge), tex.a);
}
```

Assign a `NoiseTexture2D` (with `FastNoiseLite`) to `noise_tex` in the inspector.

**Outline (2D sprite, alpha-based)**

Not run — check before use.

```glsl
shader_type canvas_item;

uniform vec4 outline_color : source_color = vec4(0.0, 0.0, 0.0, 1.0);
uniform float width : hint_range(0.0, 4.0) = 1.0;   // in texels

void fragment() {
    vec4 tex = texture(TEXTURE, UV);
    vec2 px = TEXTURE_PIXEL_SIZE * width;
    float a = 0.0;
    a = max(a, texture(TEXTURE, UV + vec2(px.x, 0.0)).a);
    a = max(a, texture(TEXTURE, UV - vec2(px.x, 0.0)).a);
    a = max(a, texture(TEXTURE, UV + vec2(0.0, px.y)).a);
    a = max(a, texture(TEXTURE, UV - vec2(0.0, px.y)).a);
    // draw outline where this pixel is transparent but a neighbour is opaque
    COLOR = mix(vec4(outline_color.rgb, a * outline_color.a), tex, tex.a);
}
```

The sprite needs transparent padding around it, or the outline gets clipped at the texture edge.

**Grass/foliage sway (3D vertex)**

Not run — check before use.

```glsl
shader_type spatial;

uniform float strength = 0.15;
uniform float speed = 2.0;

void vertex() {
    // UV.y near 0 at the top of the blade in many meshes; adjust to your UV layout
    float sway = sin(TIME * speed + VERTEX.x * 2.0) * strength * (1.0 - UV.y);
    VERTEX.x += sway;
}
```

For world-consistent waves across many instances, use world position: `vec3 world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;` and feed `world.x + world.z` into the sine.

**Toon shading + rim (3D)**

Not run — check before use.

```glsl
shader_type spatial;

uniform vec4 albedo : source_color = vec4(0.8, 0.5, 0.3, 1.0);
uniform float bands = 3.0;
uniform vec4 rim_color : source_color = vec4(1.0);
uniform float rim_power = 3.0;

void fragment() {
    ALBEDO = albedo.rgb;
    float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), rim_power);
    EMISSION = rim_color.rgb * rim * 0.5;
}

void light() {
    float ndl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
    float stepped = floor(ndl * bands) / bands;          // quantised lighting
    DIFFUSE_LIGHT += ALBEDO * LIGHT_COLOR * ATTENUATION * stepped;
}
```

**Palette swap (pixel art)**

Not run — check before use.

```glsl
shader_type canvas_item;

// Sprite drawn in greyscale "index" values; palette is an N×1 texture
uniform sampler2D palette : filter_nearest;
uniform float palette_size = 8.0;

void fragment() {
    vec4 tex = texture(TEXTURE, UV);
    float index = floor(tex.r * (palette_size - 1.0) + 0.5);
    vec2 puv = vec2((index + 0.5) / palette_size, 0.5);
    COLOR = vec4(texture(palette, puv).rgb, tex.a);
}
```

Swap the palette texture for team colours, damage tint or seasonal skins without new art.

**Screen-space wobble / heat haze (Godot 4)**

Not run — check before use.

```glsl
shader_type canvas_item;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D noise_tex : repeat_enable;
uniform float strength = 0.01;

void fragment() {
    vec2 n = texture(noise_tex, UV + vec2(TIME * 0.05, TIME * 0.03)).rg - 0.5;
    COLOR = texture(screen_tex, SCREEN_UV + n * strength);
}
```

Put it on a `ColorRect` covering the area (Godot 4 replaced Godot 3's `SCREEN_TEXTURE` built-in with the `hint_screen_texture` uniform).

## 4. HLSL (Unity URP) minimal unlit shader

Writing raw URP shaders is more verbose than Shader Graph; this is the smallest useful one (a scrolling, tinted texture).

Not run — check before use.

```hlsl
Shader "Custom/ScrollUnlit"
{
    Properties
    {
        _BaseMap ("Texture", 2D) = "white" {}
        _Tint ("Tint", Color) = (1,1,1,1)
        _Speed ("Scroll Speed", Vector) = (0.1, 0, 0, 0)
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct Varyings   { float4 positionHCS : SV_POSITION; float2 uv : TEXCOORD0; };

            TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);
            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST; float4 _Tint; float4 _Speed;
            CBUFFER_END

            Varyings vert (Attributes IN)
            {
                Varyings OUT;
                OUT.positionHCS = TransformObjectToHClip(IN.positionOS.xyz);
                OUT.uv = TRANSFORM_TEX(IN.uv, _BaseMap) + _Speed.xy * _Time.y;
                return OUT;
            }

            half4 frag (Varyings IN) : SV_Target
            {
                return SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, IN.uv) * _Tint;
            }
            ENDHLSL
        }
    }
}
```

The `CBUFFER_START(UnityPerMaterial)` block keeps the shader compatible with URP's SRP Batcher (fewer CPU draw-call costs).

### HLSL rim + dissolve fragment (drop-in for the shader above)

Not run — check before use.

```hlsl
// Add to Properties: _Noise ("Noise", 2D) = "white" {}  _Dissolve ("Dissolve", Range(0,1)) = 0
//                    _EdgeColor ("Edge", Color) = (4,1.5,0.3,1)   (HDR-ish for bloom)
// Add normalWS + viewDirWS to Varyings and fill them in vert():
//   OUT.normalWS  = TransformObjectToWorldNormal(IN.normalOS);
//   OUT.viewDirWS = GetWorldSpaceViewDir(TransformObjectToWorld(IN.positionOS.xyz));
half4 frag (Varyings IN) : SV_Target
{
    half4 col = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, IN.uv) * _Tint;
    half n = SAMPLE_TEXTURE2D(_Noise, sampler_Noise, IN.uv).r;
    clip(n - _Dissolve);                                   // discard below threshold
    half edge = step(n, _Dissolve + 0.05);
    half rim = pow(1 - saturate(dot(normalize(IN.normalWS), normalize(IN.viewDirWS))), 3);
    col.rgb += _EdgeColor.rgb * edge + rim * 0.3;
    return col;
}
```

## 5. Porting between Godot and Unity

| Godot | Unity URP HLSL |
|---|---|
| `TIME` | `_Time.y` |
| `UV` | `IN.uv` |
| `texture(tex, uv)` | `SAMPLE_TEXTURE2D(tex, sampler_tex, uv)` |
| `mix(a, b, t)` | `lerp(a, b, t)` |
| `fract(x)` | `frac(x)` |
| `discard` | `clip(value)` (discards if < 0) |
| `vec2/vec3/vec4` | `float2/float3/float4` (or `half`) |
| `uniform float x : hint_range(0,1)` | `_X ("X", Range(0,1)) = 0` in Properties + CBUFFER |
| `NORMAL`, `VIEW` (view space) | `normalWS`, `viewDirWS` (world space, compute yourself) |
| `SCREEN_UV` + `hint_screen_texture` | `_CameraOpaqueTexture` / Full Screen Pass Renderer Feature |

## 6. Reusable shader building blocks

| Effect | Core idea |
|---|---|
| Hit flash | `mix(color, white, amount)` |
| Dissolve | `discard` where `noise < progress`, glow at the edge |
| Outline (2D) | Sample neighbours' alpha; if any are opaque and this pixel isn't, draw outline colour |
| Outline (3D) | Inverted hull (second pass, vertices pushed along normals, front faces culled) or post-process edge detection |
| Scrolling (water, conveyor, lava) | `uv + speed * TIME` |
| Fresnel rim glow (3D) | `pow(1 - dot(normal, view_dir), power)` added to emission |
| Toon shading | Quantise lighting: `step(0.5, dot(N, L))` or a ramp texture |
| Wobble/heat haze | Offset screen UV by noise in a screen-space shader |
| Palette swap | Use a grayscale index into a palette texture |
| Pixel-perfect scaling | Render at low res to a SubViewport / RenderTexture, upscale with nearest filtering |
| Shockwave | Screen-space radial UV offset around a centre, ring mask `smoothstep` |
| Fog of war | Sample a low-res visibility texture, darken where 0 |

## 7. Particles

| Engine | CPU system | GPU system |
|---|---|---|
| Unity | Particle System (Shuriken) | VFX Graph (URP/HDRP, compute-capable platforms) |
| Godot | `CPUParticles2D/3D` | `GPUParticles2D/3D` (+ particle shaders) |
| Unreal | Niagara (CPU or GPU emitters) | Niagara |

Recipe for a satisfying hit effect (stack 3–5 layers, each short):
1. **Flash**: one big additive sprite, 0.05–0.1 s.
2. **Sparks**: 8–20 small stretched particles, high initial speed, drag, gravity, 0.2–0.4 s.
3. **Smoke/dust**: 3–6 soft puffs, slow, fade out over 0.5–1 s.
4. **Shockwave ring**: scale up quickly, fade.
5. Pair with screenshake, hit-stop (freeze 30–80 ms), and a sound ([[Audio in Games]]).

### One-shot burst in Godot

Not run — check before use.

```gdscript
# burst.gd  on a GPUParticles2D with one_shot = true, emitting = false, explosiveness = 1.0
extends GPUParticles2D

func play_at(pos: Vector2) -> void:
	global_position = pos
	restart()                   # resets and emits once
	await get_tree().create_timer(lifetime + 0.1).timeout
	queue_free()                # or return to a pool
```

### Emitting from code in Unity

Not run — check before use.

```csharp
[SerializeField] ParticleSystem sparks;   // Play On Awake off, Looping off, Emission rate 0
public void HitAt(Vector3 pos, Vector3 normal)
{
    sparks.transform.SetPositionAndRotation(pos, Quaternion.LookRotation(normal));
    sparks.Emit(16);                      // burst without restarting the system
}
```

Performance rules: prefer few large particles over many tiny ones (overdraw is the cost), use texture atlases/flipbooks, cap max particles, pool one-shot effects ([[Game Programming Patterns]]), and watch transparent overdraw in the profiler ([[Performance and Profiling in Engines]]). Godot GPU particles need a warm-up frame on first use; prewarm at load (emit once off-screen) to avoid a hitch.

## 8. Post-processing quick wins

- **Bloom** with HDR emissive colours makes pickups and projectiles pop (Godot: `WorldEnvironment` → Glow; Unity: Volume → Bloom; colours above 1.0 bloom).
- **Colour grading (LUT)** unifies the look of mixed assets.
- **Vignette** focuses the eye (keep subtle).
- Avoid heavy chromatic aberration, motion blur, and film grain by default; make them optional for accessibility and comfort ([[Accessibility Checklist]]).
- HDR output on HDR monitors arrived in Godot 4.7; test tone mapping on SDR and HDR displays ([[HDR, Monitors and Multi-Monitor]]).

## 9. Shader compilation stutter

The first time a material is drawn, the driver compiles a pipeline; on PC that can freeze for tens of milliseconds.
- **Godot**: Godot 4.5 added a shader baker for exporting pre-compiled shaders (**unverified** platform coverage); Godot 4 also uses ubershaders to reduce stutter. Show new materials once during a loading screen.
- **Unity**: use Graphics State Collection / PSO tracing and warm-up in Unity 6 (**unverified** API names in 6.5), keep shader variant counts low (avoid many `multi_compile` keywords), strip unused variants.
- **Unreal**: bundle a PSO cache; 5.x precaching reduces hitches.
- Everywhere: fewer unique shaders and materials = fewer compiles.

## 10. Renderer limits that change which shaders you can use

| Target | Godot renderer | Unity | What to avoid or check |
|---|---|---|---|
| Web (itch.io, portals) | **Compatibility** (OpenGL ES 3 / WebGL 2) | URP with WebGL 2 (WebGPU backend still experimental, **unverified** status in 6.5) | Compute shaders, heavy screen-texture reads, many dynamic lights; test glow/bloom in the browser |
| Low-end laptops, mobile | Mobile or Compatibility | URP with the mobile renderer asset | High particle overdraw, full-screen distortion every frame, high-resolution shadows |
| Desktop PC, Steam Deck | Forward+ (Vulkan; D3D12 default for new Windows projects since 4.6) | URP (or HDRP in maintenance) | Shader variant counts and compile hitches (section 9) |
| HDR monitors | Godot 4.7 HDR output | URP HDR output (platform-dependent) | Test tonemapping on SDR too; UI brightness slider |

Practical rules:
- Godot shaders are written once and compiled per renderer, but some built-ins and hints only work in Forward+/Mobile. If a shader shows errors only after switching to Compatibility, check that page of the shading language reference for "not supported in Compatibility".
- Colours above 1.0 only bloom when the renderer and environment support HDR glow. For a web build, fake glow with an additive soft sprite behind the object (works everywhere and costs one quad).
- Every full-screen effect costs a pass over every pixel: at 1920×1080 that is about 2.07 million fragments per pass. Two or three passes are fine on desktop; budget carefully on web and Deck.

## Worked example

**Goal:** give Orb Rush ([[Build a Small Game Start to Finish in Godot]]) its visual identity with three small shaders that work in the **Compatibility** renderer (so the web build looks the same as desktop): a **pulsing glowing orb** without relying on bloom, a **scrolling grid background** that reacts to the combo, and an **enemy spawn telegraph** ring. The palette is the one from the design table: background `#0F1021`, player `#F8F4E3`, enemies `#FF5A5F`, orbs `#48E5C2`.

### 1. Orb: soft glow drawn by the shader (no bloom needed)

Put this on a `ColorRect` (or a `Sprite2D` with a plain white texture) sized 64×64 px, centred on the orb; the actual collision circle stays 10 px.

Not run — check before use.

```glsl
shader_type canvas_item;

uniform vec4 core_color : source_color = vec4(0.282, 0.898, 0.761, 1.0);   // #48E5C2
uniform float core_radius : hint_range(0.0, 0.5) = 0.16;   // in UV units (0.5 = edge of quad)
uniform float glow_strength : hint_range(0.0, 2.0) = 0.9;
uniform float pulse_speed = 4.0;
uniform float phase = 0.0;        // set per orb so they don't pulse in sync

void fragment() {
    vec2 p = UV - vec2(0.5);
    float d = length(p);
    float pulse = 0.5 + 0.5 * sin(TIME * pulse_speed + phase);
    float core = 1.0 - smoothstep(core_radius - 0.01, core_radius + 0.01, d);
    float glow = exp(-d * mix(9.0, 7.0, pulse)) * glow_strength;    // soft falloff
    glow *= 1.0 - smoothstep(0.42, 0.5, d);                          // fade before the quad edge
    vec3 col = core_color.rgb * (core + glow);
    COLOR = vec4(col, clamp(core + glow, 0.0, 1.0));
}
```

Use additive blending for the glow: add `render_mode blend_add;` under `shader_type` if you want overlapping orbs to brighten each other (looks great on the dark background; turn it off if orbs look washed out on light themes). Set `phase` from GDScript once: `$Glow.material.set_shader_parameter("phase", randf() * TAU)` with the material set to *Local to Scene*. Remove the idle pulse in `orb.gd` (`_process`) so the shader and the script don't both pulse.

### 2. Background: scrolling grid that heats up with the combo

A full-screen `ColorRect` behind everything (on a `CanvasLayer` with layer -1 so camera shake doesn't move it, or in world space if you want parallax with the shake).

Not run — check before use.

```glsl
shader_type canvas_item;

uniform vec4 bg_color : source_color = vec4(0.059, 0.063, 0.129, 1.0);     // #0F1021
uniform vec4 line_color : source_color = vec4(0.282, 0.898, 0.761, 1.0);   // orb colour
uniform vec4 hot_color : source_color = vec4(1.0, 0.353, 0.373, 1.0);      // #FF5A5F
uniform float cell_px = 48.0;
uniform float heat : hint_range(0.0, 1.0) = 0.0;     // 0 = calm, 1 = max combo
uniform vec2 scroll = vec2(8.0, 5.0);                // px per second

void fragment() {
    vec2 px = FRAGCOORD.xy + scroll * TIME * (1.0 + heat * 3.0);
    vec2 g = abs(fract(px / cell_px) - 0.5) * cell_px;           // distance to cell centre lines, px
    float line = 1.0 - smoothstep(0.0, 1.2, min(g.x, g.y) - (cell_px * 0.5 - 1.5));
    vec2 uv = SCREEN_UV - 0.5;
    float vignette = smoothstep(0.85, 0.25, length(uv));
    vec3 lc = mix(line_color.rgb, hot_color.rgb, heat);
    vec3 col = bg_color.rgb + lc * line * (0.10 + heat * 0.25) * vignette;
    COLOR = vec4(col, 1.0);
}
```

Drive `heat` from the combo signal with a tween so it eases rather than jumps:

Not run — check before use.

```gdscript
# background.gd on the ColorRect
extends ColorRect
var _tw: Tween

func _ready() -> void:
	Events.combo_changed.connect(_on_combo)

func _on_combo(c: int) -> void:
	var target := clampf(float(c) / 10.0, 0.0, 1.0)
	if _tw: _tw.kill()
	_tw = create_tween()
	_tw.tween_method(func(v: float): material.set_shader_parameter("heat", v),
		float(material.get_shader_parameter("heat")), target, 0.25 if target > 0.0 else 0.8)
```

The background is decoration, so keep line opacity low (10–35%): enemies and orbs must stay the brightest things on screen ([[Game Input and Readability]]).

### 3. Enemy spawn telegraph ring

The enemy already grows in over 0.6 s with collision disabled; a shrinking warning ring makes the danger readable a moment earlier. Put it on a 96×96 `ColorRect` child of the enemy and drive `progress` from the same tween.

Not run — check before use.

```glsl
shader_type canvas_item;
render_mode blend_add;

uniform vec4 ring_color : source_color = vec4(1.0, 0.353, 0.373, 1.0);   // #FF5A5F
uniform float progress : hint_range(0.0, 1.0) = 0.0;   // 0 = just spawned, 1 = dangerous

void fragment() {
    float d = length(UV - vec2(0.5)) * 2.0;             // 0 centre, 1 edge
    float radius = mix(1.0, 0.25, progress);            // ring closes in
    float ring = 1.0 - smoothstep(0.0, 0.06, abs(d - radius));
    float blink = step(0.5, fract(TIME * mix(3.0, 10.0, progress)));   // blinks faster near the end
    COLOR = vec4(ring_color.rgb, ring * mix(0.4, 1.0, blink) * (1.0 - progress * 0.3));
}
```

In `enemy.gd` `_ready()`, add `t.parallel().tween_method(func(v): $Telegraph.material.set_shader_parameter("progress", v), 0.0, 1.0, _spawn_grace)` alongside the scale tween, and hide `$Telegraph` in the callback that enables collision. Give the material *Local to Scene* so each enemy has its own `progress`.

**Accessibility:** the blink reaches 10 Hz, well above the "no more than 3 flashes per second" rule in WCAG 2.3.1. That rule has an exception for flashes covering a small part of the view, which this 96 px ring is, but players with photosensitivity still benefit from a "reduce flashing" option that sets `blink` to 1.0 ([[Accessibility Checklist]]).

**Check it works:** switch the project to the Compatibility renderer and run the web export locally; the orbs should glow without `WorldEnvironment` glow enabled, and the background should heat up from teal to red as the combo passes 5. Use the Visual Profiler (Debugger → Visual Profiler) to confirm the background pass costs well under 1 ms on your machine.


## What great looks like (VFX acceptance checklist)

- [ ] **Readable first**: gameplay-relevant effects (hits, telegraphs, pickups) are visible against every background in the game, in greyscale, and at Steam Deck size; decorative effects never hide hazards.
- [ ] **Timing anatomy**: anticipation (0–150 ms) → impact (1–3 frames of the brightest flash) → follow-through (150–600 ms) → dissipation (fades out, never pops off).
- [ ] **Layered**: big moments use 3–5 layers (flash, core, sparks, smoke/debris, ring/shockwave) plus sound, shake and hit-stop ([[Game Feel and Juice]]).
- [ ] **Colour language**: player effects, enemy effects and pickups have distinct hues; damage to the player is never the same colour as healing.
- [ ] **Budgets met** (table below) with the worst case on screen; overdraw checked in the engine's overdraw view.
- [ ] **No first-use hitch**: every effect is warmed up or its shaders baked/cached before gameplay.
- [ ] **Accessibility**: flashing-reduction and screen-shake settings exist and are honoured by every effect; no full-screen flashes over 3 per second.
- [ ] **Pooled**: frequent effects (hit sparks, muzzle flashes) are reused, not instantiated per event.

## VFX recipe cards (starting numbers)

Values assume 2D at 1080p reference with ~32 px characters; scale for your art. Use one-shot particle systems with these settings, then tune by eye at full speed *and* at 25% speed.

| Effect | Layers | Particles | Lifetime | Motion | Colour/scale over life |
|---|---|---|---|---|---|
| Hit spark | flash sprite (1–2 frames) + sparks | 6–12 | 0.15–0.3 s | Burst cone 60–120° away from attacker, speed 200–500 px/s, drag high | White → hit colour; scale 1 → 0 |
| Enemy death | flash + core burst + debris + smoke puff | 12–30 total | 0.3–0.8 s | Radial burst; debris with gravity | Bright → enemy colour → dark; smoke grows 1 → 1.8 while fading |
| Pickup collect | ring + sparkle + rising "+N" text | 4–10 | 0.25–0.5 s | Ring scales 0.5 → 2; sparkles drift up | Pickup colour, additive blend |
| Muzzle flash | flash sprite + 2–4 sparks | 3–5 | 0.05–0.1 s | Forward | Very bright, gone in 2–4 frames |
| Explosion (big) | flash + fireball + smoke + debris + shockwave ring + screen shake | 30–80 | 0.6–1.5 s | Fireball fast then slow (ease-out), smoke rises | White-yellow → orange → grey; ring alpha 1 → 0 |
| Heal | soft glow + rising motes | 8–16 | 0.6–1.0 s | Upward, slow | Green/teal, never red |
| Spawn telegraph | ring that shrinks to the spawn point | 1 sprite + optional motes | 0.6–1.0 s (the warning time) | Ring 2× → 1× | Enemy colour, pulsing alpha |
| Footstep dust | small puffs | 1–3 | 0.2–0.4 s | Low, sideways | Ground colour, low alpha |

### VFX budgets (rules of thumb)

| Platform | Live particles on screen (CPU / GPU particles) | Full-screen post effects | Overdraw guidance |
|---|---|---|---|
| Mid PC | ~5,000 GPU / ~1,000 CPU | 3–5 | Keep big transparent quads few; additive is cheap-ish but layers add up |
| Steam Deck | ~2,000 GPU / ~500 CPU | 2–3 | Watch smoke: large soft sprites are the classic overdraw killer |
| Mobile mid-range | ~300–500 | 0–1 | Opaque cut-out sprites over alpha where possible; small textures |
| Web (WebGL 2) | ~500–1,000 | 1–2 | GPU particles may fall back or cost more; test in the target browser |

Measure: Godot's Visual Profiler and *Overdraw* debug draw; Unity Frame Debugger and the Scene view *Overdraw* mode (URP Rendering Debugger); Unreal `ShaderComplexity` view mode. Details: [[Performance and Profiling in Engines]].

## Damage vignette and low-health pulse (Godot 4.7, complete)

A screen-space effect on a `CanvasLayer` → full-rect `ColorRect` with this shader; drive `intensity` from gameplay.

Not run — check before use.

```glsl
shader_type canvas_item;

uniform float intensity : hint_range(0.0, 1.0) = 0.0;   // 0 = none, 1 = strong
uniform vec4 tint : source_color = vec4(0.8, 0.05, 0.05, 1.0);
uniform float softness : hint_range(0.05, 1.0) = 0.45;
uniform float pulse_speed = 0.0;                         // > 0 for low-health heartbeat

void fragment() {
	vec2 uv = SCREEN_UV - 0.5;
	uv.x *= SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x;    // keep it round on wide screens
	float d = length(uv);
	float pulse = pulse_speed > 0.0 ? 0.75 + 0.25 * sin(TIME * pulse_speed) : 1.0;
	float edge = smoothstep(0.75 - softness, 0.75, d);
	COLOR = vec4(tint.rgb, edge * intensity * pulse * tint.a);
}
```

```gdscript
# damage_vignette.gd - on the ColorRect
extends ColorRect

var _flash := 0.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	Events.player_hit.connect(func(_dmg: int) -> void: _flash = 1.0)

func _process(delta: float) -> void:
	_flash = move_toward(_flash, 0.0, delta * 3.0)              # fades in ~0.33 s
	var low := 1.0 - clampf(Game.player_health / 30.0, 0.0, 1.0) # starts below 30 HP
	var mat := material as ShaderMaterial
	var strength := maxf(_flash * 0.8, low * 0.5)
	if Settings.reduce_flashing:
		strength *= 0.5
	mat.set_shader_parameter("intensity", strength)
	mat.set_shader_parameter("pulse_speed", 6.0 if low > 0.0 else 0.0)
```

`Events`, `Game` and `Settings` are the autoloads from [[Build a Small Game Start to Finish in Godot]]; replace them with your own.

## Particles: CPU or GPU, Shuriken or VFX Graph

| Engine | Options | Pick |
|---|---|---|
| Godot | `GPUParticles2D/3D` (fast, needs GPU compute support), `CPUParticles2D/3D` (works everywhere, fewer particles) | GPU for desktop; CPU for Compatibility renderer and web if GPU particles misbehave (the editor can convert one to the other) |
| Unity | Particle System (Shuriken, CPU, works everywhere, collisions and sub-emitters), VFX Graph (GPU, millions of particles, needs compute) | Shuriken for most indie games and mobile; VFX Graph for big GPU effects on PC/console |
| Unreal | Niagara (CPU and GPU emitters) | Niagara; Cascade is legacy |

## Second worked example: a hero shader for a web landing page

**Goal:** the animated background on a game's (or SaaS product's) landing page: a soft, slowly moving gradient-noise field behind the headline, cheap enough for phones, with a static fallback. The same fragment-shader skills apply outside engines. Landing-page design references: [[Sleek Landing Page and Marketing Site References]]; web performance budgets: [[Web Performance and Core Web Vitals]].

Not run — check before use (plain WebGL 2, no library).

```html
<canvas id="hero" aria-hidden="true"></canvas>
<script type="module">
const canvas = document.getElementById("hero");
const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!gl) { canvas.style.background = "linear-gradient(135deg,#0f172a,#312e81)"; }  // static fallback
else {
  const vs = `#version 300 es
  in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
  const fs = `#version 300 es
  precision mediump float;
  uniform vec2 res; uniform float t; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv = gl_FragCoord.xy / res; vec2 q = uv * vec2(res.x/res.y, 1.) * 2.5;
    float v = n(q + t*0.05) * 0.6 + n(q*2. - t*0.08) * 0.4;
    vec3 a = vec3(0.06,0.09,0.16), b = vec3(0.19,0.18,0.51), c = vec3(0.02,0.52,0.78);
    vec3 col = mix(mix(a,b,uv.y + v*0.4), c, smoothstep(0.55,0.95,v) * 0.35);
    o = vec4(col, 1.);
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);  // one big triangle
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "res"), uT = gl.getUniformLocation(prog, "t");

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  function frame(ms) {
    const scale = Math.min(devicePixelRatio, 1.5) * 0.5;      // render at half res: it's a blur anyway
    const w = Math.floor(canvas.clientWidth * scale), h = Math.floor(canvas.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, reduceMotion ? 0 : ms / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduceMotion && visible) requestAnimationFrame(frame);
    else if (!reduceMotion) setTimeout(() => requestAnimationFrame(frame), 500);   // poll cheaply while hidden
  }
  requestAnimationFrame(frame);
}
</script>
```

**Edge cases:** honour `prefers-reduced-motion` (render one still frame); render at half resolution and cap DPR so phones don't burn battery; stop when off-screen; keep headline text contrast ≥ 4.5:1 over the brightest part of the gradient. **Check it works:** Lighthouse performance score unchanged within noise; DevTools Performance shows the frame cost well under 2 ms on a mid laptop; with reduced motion enabled, the background is static.

## Common AI mistakes with shaders and VFX

| Mistake | Fix |
|---|---|
| Godot 3 shader syntax (`hint_color`, `SCREEN_TEXTURE` built-in) | Godot 4: `source_color`, and `uniform sampler2D screen_tex : hint_screen_texture` |
| Built-in RP / `UnityCG.cginc` shaders in URP | URP HLSL includes (`Core.hlsl`) or Shader Graph |
| Per-enemy unique material for a flash, causing batch breaks | `instance uniform` (Godot), MaterialPropertyBlock (Unity), dynamic material instances only where needed (Unreal) |
| Dozens of full-screen effects stacked | Budget post effects per platform (table above) |
| Huge soft smoke sprites everywhere | Fewer, smaller, shorter-lived; check overdraw view |
| Effects that ignore the reduce-flashing/shake settings | Route intensity through one settings value |
| `discard` used heavily on mobile | Prefer alpha blending or cut-outs designed for the platform; `discard` can disable early depth tests on some GPUs |
| Branching on uniforms in hot shaders "for flexibility" | Shader variants/keywords or separate materials |
| Spawning a new particle node per hit and never freeing it | One-shot with `finished` → free, or pool and restart |

## Pitfalls
- **Editing a shared material** at runtime changes every object using it. Copy or use per-instance parameters.
- **Branching per pixel** on expensive work. Use `step`/`mix`, or split materials.
- **Alpha blending everything** (sorting issues and overdraw). Use alpha clip/cutout where you can.
- **Forgetting sRGB/linear**: in Godot mark colour uniforms `source_color`; textures used as data (noise, masks) should not be sRGB.
- **Godot 3 shader code** (`SCREEN_TEXTURE`, `hint_color`) in Godot 4. Use `hint_screen_texture`, `source_color`.
- **Particles that never die** (looping on a one-shot effect) and pile up.
- **Effects that hide gameplay.** Readability first ([[Game Input and Readability]]).

## Quick reference

| Need | Godot | Unity URP | Unreal |
|---|---|---|---|
| Time | `TIME` | `_Time.y` | Time node |
| Screen texture | `hint_screen_texture` | Opaque Texture / Full Screen Pass | SceneTexture node |
| Set from code | `set_shader_parameter` | `material.SetFloat` / MPB | Dynamic Material Instance `SetScalarParameterValue` |
| Global value | `RenderingServer.global_shader_parameter_set` | `Shader.SetGlobalFloat` | Material Parameter Collection |
| GPU particles | `GPUParticles2D/3D` | VFX Graph | Niagara |
| Post | `WorldEnvironment` | Volume | Post Process Volume |

## FAQ

**Visual Shader or code in Godot?** Visual Shader to learn and for artist-facing materials; code for anything you will copy between projects or that needs loops. They compile to the same thing.

**Why does my shader parameter change every enemy at once?** The material is shared. Tick *Local to Scene*, `duplicate()` the material, or use instance uniforms in 3D (section 3).

**How do I make bloom work in a web build?** Don't rely on it. Draw the glow in the shader or with an additive sprite (worked example), which looks the same on every renderer.

**Shader Graph or HLSL in Unity URP?** Shader Graph for almost everything; HLSL when you need a custom lighting model, a renderer feature, or tight control of variants. Keep the `CBUFFER_START(UnityPerMaterial)` block for SRP Batcher compatibility.

**What causes the first-hit stutter on my explosion?** Shader or pipeline compilation, or GPU particle warm-up on first use. Show the effect once during loading or use the engine's shader baking / PSO cache (section 9).

**How many particles is too many?** Count overdraw, not particles: 50 large soft smoke puffs covering the screen cost more than 2,000 tiny sparks. Profile on your lowest target device ([[Performance and Profiling in Engines]]).

**How do I port a Shadertoy effect to Godot?** Replace `iTime` with `TIME`, `fragCoord` with `FRAGCOORD.xy`, `iResolution` with `1.0 / SCREEN_PIXEL_SIZE`, write to `COLOR` instead of `fragColor`, and check the licence of the Shadertoy (many are CC BY-NC-SA, which blocks commercial use).

**Do shaders affect gameplay?** They shouldn't. Keep hit detection and timing in scripts; shaders only show state. That keeps web, desktop and "reduced effects" builds playing identically.

**How many particles is too many?** Use the budget table as a starting point and measure. On mobile and web, a few hundred live particles with small textures is a safe ceiling for most 2D games.

**How long should a hit effect last?** The bright part 1–3 frames, the whole effect 0.15–0.3 s. Long effects blur the action and hide the next threat.

**Does a landing-page shader hurt SEO or Core Web Vitals?** Not if it's decorative, lazy, rendered at reduced resolution, and stops when off-screen; the headline must not wait for WebGL to appear (second worked example).

## Unverified / changes fast
- Godot 4.5 shader baker coverage; 2D per-instance uniforms.
- Unity 6.5 PSO warm-up API names; MPB + SRP Batcher interaction.
- Unreal 5.8 Substrate Toon Shading is experimental.

- Particle and post-effect budgets per platform are rules of thumb; measure on target hardware.
- `instance uniform` support for `canvas_item` shaders on the Godot Compatibility renderer.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — GDQuest Godot shaders (`gdquest-demos/godot-shaders`), Universal Rendering Examples and Boat Attack for URP techniques.
- [[Talks, Courses and Channels Worth Your Time]] — GDC game feel and VFX talks, plus shader-focused YouTube channels listed there.
- [[Official Documentation Directory]] — Godot shading language, Unity Shader Graph and Unreal Material docs entry points.
- Godot shading language reference — https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/shading_language.html
- Godot Shaders community library (check each shader's licence) — https://godotshaders.com/
- The Book of Shaders (fragment shader fundamentals) — https://thebookofshaders.com/
- Unity Shader Graph manual — https://docs.unity3d.com/Packages/com.unity.shadergraph@latest

- [[Sleek Landing Page and Marketing Site References]] — visual targets for the web hero example.

## Sources
- https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/shading_language.html (Godot shading language)
- https://unity.com/topics/render-pipelines-strategy-for-2026 (URP focus)
- https://godotengine.org/releases/4.6/ (4.6 rendering changes) and https://phoronix.com/news/godot-4.7-released (4.7 HDR output)
- https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available (Substrate production-ready)
- https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available (Substrate Toon Shading experimental)

- MDN WebGL 2 reference and `prefers-reduced-motion` — https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext (not re-fetched 2026-12-01)
- Godot docs, CanvasItem shaders (`SCREEN_UV`, `SCREEN_PIXEL_SIZE`) — https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/canvas_item_shader.html

## Related
- [[Game Feel Implementation in Godot, Unity and Unreal]] — feedback director with hit-stop, shake, flash and rumble code per engine
- [[Game Feel and Juice]] · [[Audio in Games]] · [[Performance and Profiling in Engines]]
- [[Game Maths Essentials]] · [[Procedural Generation Recipes]] (noise)
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]]
- [[Game Engines & Gamedev MOC]]
