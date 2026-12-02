---
created: 2026-12-02
updated: 2026-11-30
tags: [roblox, luau, vfx, particles, beams, trails]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "The Roblox VFX building blocks in depth: how premium effects are layered and timed, texture making rules, ParticleEmitter shapes, orientation, squash, flipbooks (Grid and Custom layouts, 30 fps cap) and engine caps (Rate 400/100 mobile, Lifetime 20 s), curve recipes, element colour palettes, Beams, Trails, mesh and scrolling-texture effects, Highlight (255 cap, first one costs most), lights and post effects, plus a strict-Luau VfxFactory that builds effects from typed presets in code."
use-when: ["making any particle, beam, trail, mesh or glow effect in Roblox", "an effect looks cheap, flat or noisy and needs to look premium", "building VFX from code because the effect must be generated or tuned by an AI", "choosing textures, flipbook layouts and colours for elemental effects", "checking engine limits for particles, flipbooks and highlights"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-02
---

# Roblox VFX Toolkit — Particles, Beams, Trails and Mesh Effects

> [!summary] TL;DR
> - A premium effect is **layered and timed**: a 1–3 frame **flash**, a readable **main shape** (mesh or flipbook), **secondary** sparks/debris, a lingering **residue** (smoke, embers), plus **light**, **sound** and a touch of **camera**. Each layer is cheap; the combination sells it.
> - Engine facts (docs, 2026-12-02): `Rate` max **400/s per emitter (100 on mobile)**, `Lifetime` capped at **20 s**, `FlipbookFramerate` max **30 fps**, flipbook layouts `None`/`Grid2x2`/`Grid4x4`/`Grid8x8`/`Custom` (`FlipbookSizeX/Y` 1–64), flipbooks are **auto-disabled on low-memory clients**, `Highlight` shows up to **255** at once and the first one costs the most (up to ~1 ms GPU on mobile).
> - Shape the motion with curves: `Size` pops then shrinks, `Transparency` holds then fades, `Squash` + `VelocityParallel` for streaks, `Drag` for snappy-then-slow, `LightEmission = 1` for additive glow with a dark-background texture.
> - Use **mesh effects** (rings, slashes, spheres, swirls with tweened size and transparency, or scrolling `Texture`s) for big readable shapes — one mesh beats 200 particles on a phone.
> - Build effect templates **in code from typed presets** (VfxFactory below) so an AI or a designer can tune numbers in one table, then play them from the client pool in [[Animation and VFX in Roblox]] or the combat module in [[Combat and Ability VFX Recipes in Roblox]].

## Use this note when
- You are making or reviewing any visual effect and want it to look like a top Roblox game, not a default sparkle.
- You need exact property behaviour, limits and texture rules.
- Read instead: [[Combat and Ability VFX Recipes in Roblox]] for ready-made hit/slash/projectile recipes and the networking; [[Weather, Day-Night and Environment Effects in Roblox]] for rain, snow, fog and ambient effects; [[VFX and Animation Performance in Roblox]] for budgets and profiling; [[UI Animation and Juice in Roblox]] for screen-space effects; [[Building, Terrain and Lighting Workflow]] for scene lighting.

## Anatomy of a premium effect

| Layer | What | Duration | Typical tool |
|---|---|---|---|
| 1. Flash / core | Bright, white-hot centre; tells the eye "here, now" | 1–3 frames (0.03–0.06 s) | 1 particle, big, `LightEmission 1`, flipbook or soft circle; or a Neon sphere |
| 2. Main shape | The silhouette that defines the effect (slash arc, ring, burst, beam) | 0.1–0.3 s | Mesh effect, flipbook explosion, beam, trail |
| 3. Secondary | Sparks, shards, droplets that fly out | 0.2–0.6 s | `Emit(10–30)`, streaks with `Squash` |
| 4. Residue | Smoke, embers, dust, lingering glow | 0.5–2 s | Low-count soft particles, `LightInfluence 1`, slow |
| 5. Light | Brief real light on the scene | 0.05–0.2 s | `PointLight` tween, `Shadows = false` |
| 6. Sound | Transient + body + tail | matches | Pitch-randomised, layered ([[Audio and Sound Design on Roblox]]) |
| 7. Camera | Shake, hitstop, FOV punch, colour tint | 0.05–0.3 s | Client only, respects reduced motion ([[UI Animation and Juice in Roblox]]) |

Timing principle: **fast in, slow out**. Everything peaks within the first 50–100 ms and then decays over 3–10× that. Effects that fade in slowly read as "lag".

Readability principles:
- **Value contrast first, colour second.** A white core over a saturated mid over a dark residue reads on any background.
- **One dominant shape.** If you can't describe the silhouette in one word (ring, arc, pillar, burst), it's noise.
- **Two or three colours per element**, from the palette table below.
- **Scale with importance** (light hit < heavy hit < ultimate); see intensity tiers in [[Game Feel and Juice]].

## Textures

| Rule | Why |
|---|---|
| Additive effects (fire, energy, sparks): **white/grey shape on black** or on transparent, `LightEmission = 1` | Additive blending: black adds nothing, brightness becomes glow |
| Alpha effects (smoke, dust, debris): white shape with a soft alpha edge on transparent, `LightEmission = 0`, `LightInfluence = 1` | Takes scene lighting; looks solid |
| Paint the texture **grayscale** and colour it with `Color` | One texture serves every element |
| Soft edges, no hard square borders, 2–4 px empty padding | Square cut-offs are the #1 cheap-VFX tell |
| Flipbooks: equal cells, transparent spacing between frames (mip filtering needs it) | Bleeding between frames |
| 256×256 for small sparks/glows, 512×512 for most flipbooks, 1024×1024 only for hero 8×8 flipbooks | Memory on phones ([[VFX and Animation Performance in Roblox]]) |
| Reuse a small shared texture set (soft circle, spark streak, smoke puff, ring, star, slash arc, noise) | Fewer unique textures = less memory and faster loads |

Sources: paint in Krita/Photoshop/GIMP, render flipbooks from Blender or EmberGen-style tools, or use licensed packs ([[Free Game Assets & Licences]]). Upload as images through the Asset Manager/Creator Hub under the experience owner. Built-in engine textures such as `rbxasset://textures/particles/sparkles_main.dds` (the default emitter texture), `fire_main.dds` and `smoke_main.dds` work without uploads (present in current clients — **unverified** for every platform).

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-01-roblox-docs-8x8-explosion-flipbook-texture.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/lighting-and-effects/particle-emitter/8x8-Explosion.png -->
> [!example]- Spec: Roblox docs — 8×8 explosion flipbook
> **What:** A 1024×1024 sprite sheet with 64 explosion frames for `FlipbookLayout = Grid8x8`.
> **Layout:** 8 columns × 8 rows, frames read left-to-right, top-to-bottom; transparent spacing between cells.
> **Palette:** grayscale/warm fire on transparent (est.); recolour with `Color`.
> **Type:** n/a.
> **Components:** One ParticleEmitter, `FlipbookMode = OneShot`, `Lifetime` ≈ frames ÷ framerate.
> **Why it works:** One particle plays a whole hand-made explosion; far cheaper than simulating it with hundreds of particles.
> **Rebuild:** `FlipbookLayout = Grid8x8`, `FlipbookFramerate = NumberRange.new(30)`, `Lifetime = NumberRange.new(64/30)` for a full play, or fewer frames at 30 fps with a shorter lifetime.
Source: [Roblox Creator Docs: Particle emitters](https://create.roblox.com/docs/effects/particle-emitters)

## ParticleEmitter in depth

### Emission
- **Parent:** a `BasePart` emits from its volume/shape; an `Attachment` emits from a point. Attachments are the norm for effects attached to characters and weapons.
- **Shape** (`Box`, `Sphere`, `Cylinder`, `Disc`), **ShapeStyle** (`Volume`/`Surface`), **ShapeInOut** (`Outward`/`Inward`/`InAndOut`), **ShapePartial** (hollow rings and domes). Sphere and Cylinder don't display correctly on an Attachment — use a part parent.
- **EmissionDirection** (`NormalId`) + **SpreadAngle** (`Vector2`, degrees per axis).
- **Rate** (continuous) vs **`Emit(n)`** (burst; default 16). Number of live particles ≈ `Rate × Lifetime`. Caps: 400/s per emitter, 100/s on mobile.
- **Lifetime** max 20 s. **Speed** `NumberRange` (negative reverses); changing it doesn't affect live particles.
- **VelocityInheritance** (0–1): particles keep some of the parent's velocity — essential for trails of sparks behind a moving sword or projectile.
- **WindAffectsDrag** + `Drag > 0`: particles follow `Workspace.GlobalWind` (rain, embers, leaves).

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-02-roblox-docs-particle-emitter-disc-shape.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/lighting-and-effects/particle-emitter/Shape-Disc.jpg -->
> [!example]- Spec: Roblox docs — Disc emitter shape
> **What:** Particles emitted from a flat disc — the base for ground rings, portals and auras.
> **Layout:** Part with emitter, particles across a circular area.
> **Palette:** default sparkles (est.).
> **Type:** n/a.
> **Components:** `Shape = Disc`, `ShapeStyle = Volume`/`Surface`.
> **Why it works:** Surface + Outward on a disc gives an expanding ring of particles with no scripting.
> **Rebuild:** Part 0.2 thick, `Shape = Disc`, `ShapeStyle = Surface`, `ShapeInOut = Outward`, `Speed` 8–12, `Emit(40)`.
Source: [Roblox Creator Docs: Particle emitters](https://create.roblox.com/docs/effects/particle-emitters)

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-03-roblox-docs-cylinder-emitter-with-shapepartial-0-5.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/lighting-and-effects/particle-emitter/Cylinder-ShapePartial-0.5.jpg -->
> [!example]- Spec: Roblox docs — ShapePartial on a cylinder
> **What:** A cylinder emitter with `ShapePartial = 0.5`, narrowing the radius on the emission side.
> **Layout:** Cone-like column of particles.
> **Palette:** default (est.).
> **Type:** n/a.
> **Components:** `Shape = Cylinder`, `ShapePartial`.
> **Why it works:** Gives tornado/pillar/beam-up shapes without extra parts.
> **Rebuild:** Cylinder part, `EmissionDirection = Top`, `ShapePartial` 0–0.5, `Speed` 5–15, `RotSpeed` for swirl.
Source: [Roblox Creator Docs: Particle emitters](https://create.roblox.com/docs/effects/particle-emitters)

### Look
- **Orientation:** `FacingCamera` (default), `FacingCameraWorldUp` (rain, grass, fire tongues that stay upright), `VelocityParallel` (streaks along motion: sparks, rain, speed lines), `VelocityPerpendicular` (flat rings/discs facing the direction of travel: shockwave puffs).
- **Squash** (`NumberSequence`): >0 shrinks horizontally and stretches vertically; <0 the reverse. Rain uses a positive value (docs example 3); use negative with `VelocityParallel` streaks per the docs.
- **LightEmission** 0 = normal blend, 1 = additive. **LightInfluence** 0 = ignore scene light (glows), 1 = lit (smoke, dust). **Brightness** scales intensity when `LightInfluence` is 0; values above 1 feed Bloom.
- **ZOffset** moves render order towards (+) or away (−) from the camera — +1 for flashes that must sit on top, −1 for ground decals.
- **Rotation / RotSpeed** (`NumberRange`, degrees): random start rotation (0–360) on every soft particle hides repetition.
- **LockedToPart**: particles move with the parent (auras, held torches). Off for anything left behind (smoke trails).
- **TimeScale** (0–1): slow-motion for an emitter — sync with hitstop or a bullet-time moment.

### Flipbooks
| Property | Values / notes |
|---|---|
| `FlipbookLayout` | `None`, `Grid2x2` (4), `Grid4x4` (16), `Grid8x8` (64), `Custom` (`FlipbookSizeX` columns × `FlipbookSizeY` rows, each 1–64; non-square and non-power-of-two textures allowed) |
| `FlipbookMode` | `Loop`, `OneShot` (play once over the particle's life), `PingPong`, `Random` |
| `FlipbookFramerate` | `NumberRange`, max 30 fps |
| `FlipbookStartRandom` | Random start frame — use for looping fire/smoke so particles don't sync |
| `FlipbookBlendFrames` | Blend between frames (smoother low-frame-count flipbooks) |

`Custom` layouts were announced as a client beta on 13 Oct 2025 and now appear in the particle docs; full-release status is **unverified**. Custom layouts let you pack e.g. 4×8 cells into a 512×512 texture or non-square sheets, saving memory.

Flipbooks cost memory and clients disable them automatically under memory pressure (likely on older phones) — design the effect so it still reads as a soft blob if the flipbook drops to frame 0.

### Curve recipes (NumberSequence / ColorSequence)
Sequences allow a limited number of keypoints (commonly 20 — **unverified**); you rarely need more than 4–5.

| Recipe | Keypoints (time → value) | Use |
|---|---|---|
| Pop then shrink (Size) | 0 → 0.2, 0.1 → 1.0, 1 → 0 | Sparks, magic motes |
| Grow and fade (Size) | 0 → 0.5, 1 → 3 | Smoke puffs, shock dust |
| Hold then fade (Transparency) | 0 → 0, 0.6 → 0.1, 1 → 1 | Most particles |
| Fade in/out (Transparency) | 0 → 1, 0.15 → 0.2, 0.8 → 0.3, 1 → 1 | Ambient motes, auras (no popping in) |
| Flicker (Transparency, with envelope) | 0 → 0, 0.2 → 0.5 (env 0.3), 0.5 → 0.2 (env 0.3), 1 → 1 | Fire, electricity |
| Hot-to-cool (Color) | 0 → white, 0.15 → element bright, 0.6 → element dark, 1 → dark/grey | Fire, explosions, magic |
| Streak stretch (Squash) | 0 → 2, 1 → 0.5 | Sparks that slow down |

### Element palettes (starting points)
Hex values in code so Obsidian doesn't tag them. Use with additive (`LightEmission 1`) cores and lit (`LightEmission 0`, `LightInfluence 1`) residue.

| Element | Core | Main | Edge / residue | Notes |
|---|---|---|---|---|
| Fire | `#FFF6D6` | `#FF8A1F` | `#7A1E06` → smoke `#2B2B2B` | Upward `Acceleration`, embers with `WindAffectsDrag` |
| Ice | `#FFFFFF` | `#7FD8FF` | `#2A6DB5` | Shards as mesh or sharp texture, `FacingCameraWorldUp` crystals |
| Lightning | `#FFFFFF` | `#8FB8FF` or `#F7FF7A` | `#4B2CFF` | Beams with jagged `CurveSize`, 1–2 frame flashes |
| Poison | `#E9FFB0` | `#7BE33C` | `#2E5E12` | Bubbly flipbook, slow rising residue |
| Holy / light | `#FFFFFF` | `#FFE27A` | `#FFB23D` | Vertical pillars, star sparkles, soft bloom |
| Void / dark | `#E8C8FF` | `#7A2CFF` | `#12001F` | Inward `ShapeInOut`, negative-feeling motion (implode), dark core with bright rim |
| Water | `#FFFFFF` | `#4FC3F7` | `#0D47A1` | Splash flipbooks, droplets with gravity, foam ring |
| Wind | `#FFFFFF` | `#D9F7F2` (low alpha) | — | Streak lines `VelocityParallel`, swirl meshes, mostly transparency |
| Earth | `#F2D9A6` | `#9C6B3A` | `#4A3320` | Debris meshes, dust puffs, `LightInfluence 1` |
| Blood-free impact (all-ages) | `#FFFFFF` | `#FFD54A` | `#FF7A1A` | Stars/sparks instead of gore keeps maturity labels low |

## Beams

A Beam draws a textured strip between `Attachment0` and `Attachment1` as a cubic Bézier: control points sit `CurveSize0` studs along Attachment0's +X and `CurveSize1` studs along Attachment1's −X. Rotating the attachments bends the beam.

| Property | Notes |
|---|---|
| `Width0`, `Width1` | Studs at each end; taper to 0 for lightning and tethers |
| `TextureMode` | `Wrap`/`Static`: repeats = length ÷ `TextureLength`; `Stretch`: repeats `TextureLength` times over the whole beam |
| `TextureSpeed` | Scroll speed — energy flow, conveyor arrows, waterfalls |
| `Segments` | Curve smoothness; keep low (≤ 10) for straight beams |
| `FaceCamera` | Always face the camera (lasers, tethers); off for flat ground arrows |
| `LightEmission`, `LightInfluence`, `Brightness`, `ZOffset` | As particles |
| `Color`, `Transparency` | Sequences along the length (fade both ends) |

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-04-roblox-docs-beam-bezier-curvature-diagram.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/engine-api/classes/Beam/Curvature-Diagram.png -->
> [!example]- Spec: Roblox docs — Beam curvature diagram
> **What:** How `CurveSize0`/`CurveSize1` place the Bézier control points along each attachment's X axis.
> **Layout:** Two attachments, P0–P3 control points, the resulting curve.
> **Palette:** diagram colours (est.).
> **Type:** n/a.
> **Components:** Beam, two Attachments.
> **Why it works:** Explains why rotating an attachment bends the beam — the key to arcs, whips and lightning.
> **Rebuild:** For an arc from a hand to a target, rotate Attachment0 so +X points up-forward and set `CurveSize0 = distance * 0.4`.
Source: [Roblox Creator Docs: Beams](https://create.roblox.com/docs/effects/beams)

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-05-roblox-docs-beam-texture-modes-wrap-and-static.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/engine-api/enums/TextureMode/Wrap-Static.png -->
> [!example]- Spec: Roblox docs — TextureMode Wrap/Static
> **What:** Texture repeats by world length (`TextureLength` studs per repeat).
> **Layout:** Same texture on beams of different lengths.
> **Palette:** sample texture (est.).
> **Type:** n/a.
> **Components:** Beam/Trail `TextureMode`.
> **Why it works:** Repeating by length keeps detail density constant — right for ropes, chains, arrows.
> **Rebuild:** `TextureMode = Wrap`, `TextureLength = 2`, `TextureSpeed = 1` for a flowing tether.
Source: [Roblox Creator Docs: Beams](https://create.roblox.com/docs/effects/beams)

Beam recipes:
- **Lightning:** 2–4 beams between the same attachments with random `CurveSize0/1` (−3…3) re-randomised every 0.05 s for 0.2 s, `Width0` 0.6 → `Width1` 0.1, `LightEmission 1`, a jagged texture, plus a white flash particle at the target.
- **Laser:** two beams (core white thin, outer coloured wide, `Transparency` 0.4), `FaceCamera = true`, `TextureSpeed` 4, a hit glow particle at the end point; raycast each frame on the client to place Attachment1.
- **Quest/navigation arrow:** flat beam on the ground (`FaceCamera = false`) with an arrow texture, `TextureMode = Wrap`, `TextureSpeed` 1.5, ending at the objective ([[Discovery and the Algorithm]] uses one for first-minute guidance).
- **Tether / chain:** `Wrap` with a chain-link texture, `CurveSize` sag from distance.

## Trails

A Trail leaves a ribbon between two attachments as they move; its width is the distance between the attachments.

| Property | Notes |
|---|---|
| `Lifetime` | Seconds the ribbon persists: 0.08–0.2 for slashes, 0.3–0.6 for movement trails |
| `MinLength` | Minimum segment length before a new segment is created — raise it to save cost on slow movers |
| `MaxLength` | Cap total length (0 = unlimited) |
| `WidthScale` | `NumberSequence` along the trail (taper tail to 0) |
| `FaceCamera` | Off for blade slashes (keep the blade's plane); on for ribbons on thin objects |
| `TextureMode`, `TextureLength` | As beams; `Stretch` for a single slash gradient |
| `LightEmission`, `LightInfluence`, `Brightness` | Additive for energy slashes |
| `Clear()` | Wipe the trail instantly (on teleport/respawn to avoid a long streak) |

Recipes:
- **Sword slash:** attachments at hilt-side and tip of the blade, `FaceCamera = false`, `Lifetime` 0.12, gradient texture bright at the leading edge, `Transparency` 0 → 1 along the trail, enabled only between the `SwingStart`/`SwingEnd` markers.
- **Dash streak:** attachments at shoulder height across the torso, `Lifetime` 0.25, `WidthScale` 1 → 0, white → element colour.
- **Projectile tail:** attachments 0.4 studs apart inside the projectile, `Lifetime` 0.2, plus a `VelocityInheritance 0.3` ember emitter.
- **Call `Clear()`** whenever you teleport the parent, or a trail streaks across the map.

## Mesh and surface effects

Mesh VFX are `MeshPart`s (or `Part`s with special shapes) that you tween. Big, clean, cheap, and they read at phone size.

| Mesh | Animation | Use |
|---|---|---|
| Flat ring (torus) | Size 0.2 → R×2 over 0.25–0.4 s (Quint Out), Transparency 0.1 → 1 | Shockwaves, landings, AoE confirms |
| Half-sphere / dome | Size up + fade, slight rotation | Explosions, shields popping |
| Slash arc (crescent mesh) | Spawn at swing CFrame, scale X 0.6 → 1.2, fade over 0.15 s, slight forward move | Sword slashes that read better than trails |
| Swirl cone | Rotate Y 360°/0.4 s + fade | Tornado, charge-up, portal |
| Pillar (cylinder) | Scale Y 0 → H fast, X/Z shrink, fade | Holy beam, summon, level-up |
| Spikes (cone cluster) | Rise from ground with Back easing, hold, sink | Earth attacks, telegraph confirms |
| Ground crack decal | `Decal` on a flat part, Transparency fade over 2–4 s | Residue after a slam |

Material and colour:
- `Material = Neon` glows (and blooms) — good for cores and rings; tint via `Color`.
- `ForceField` material gives an animated shimmer for shields.
- Textured meshes (`TextureID` on a `MeshPart`) with `Transparency` tween for detailed slash arcs; a `SurfaceAppearance` cannot be tweened for transparency the same way — use a plain texture for fading meshes (**unverified** edge cases).
- **Scrolling textures:** a `Texture` instance on a part face with `OffsetStudsU/V` changed each frame (or tweened) creates flowing energy on shields, portals and lava without particles.
- Set `CanCollide`, `CanQuery`, `CanTouch` false, `CastShadow` false, `Anchored` true on every VFX part.

## Highlight

| Property | Notes |
|---|---|
| `Adornee` | Model/part to highlight (or parent the Highlight to it) |
| `FillColor`, `FillTransparency` | Interior tint |
| `OutlineColor`, `OutlineTransparency` | Outline |
| `DepthMode` | `AlwaysOnTop` (through walls) or `Occluded` |
| `Enabled` | Toggle with no cost; a disabled Highlight still uses a slot |

Docs (2026-12-02): up to **255** Highlights display at once on a client (extras silently ignored); the **first** rendered Highlight carries most of the cost (up to 1 ms GPU on mobile) and more add little; on mobile the cost grows with screen area covered; adding/removing can rebuild geometry and spike, so **reuse and toggle** rather than create/destroy. (The older "31" figure in some notes is outdated.)

*(Screenshot `roblox-vfx-toolkit-particles-beams-trails-and-mesh-06-roblox-docs-highlight-yellow-outline-example.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/ui/highlighting-objects/Overview-Yellow-Outline.jpg -->
> [!example]- Spec: Roblox docs — Highlight outline
> **What:** A model with a yellow outline Highlight.
> **Layout:** Single object in a scene, outline traces the silhouette.
> **Palette:** outline `#FFD400` (est.) on a neutral scene.
> **Type:** n/a.
> **Components:** Highlight with `FillTransparency = 1`.
> **Why it works:** Clean selection/interaction cue without editing the model's materials.
> **Rebuild:** One shared Highlight; set `Adornee` to whatever is hovered; `OutlineColor` per rarity; `DepthMode = Occluded` unless it's an objective.
Source: [Roblox Creator Docs: Highlighting](https://create.roblox.com/docs/effects/highlighting)

Uses: hit flash (white fill 0 → 1 over 0.12 s on the damaged model), hover/selection, objective through walls (`AlwaysOnTop`), rarity glow on dropped loot.

## Lights and post effects

- **Flash light:** `PointLight` `Brightness` 0 → 6 → 0 over 0.15 s, `Range` 8–16, `Shadows = false`, colour = element main. Under `LightingStyle = Realistic` only a limited number of shadow-casting lights render — keep effect lights shadowless.
- **Post effects** (`BloomEffect`, `ColorCorrectionEffect`, `BlurEffect`, `DepthOfFieldEffect`, `SunRaysEffect`): parent temporary ones to `Workspace.CurrentCamera` so they are local; tween in and out within 0.1–0.5 s for ultimates. `ColorGradingEffect` (with `TonemapperPreset` `Default`/`Retro`) exists and is applied only when parented to `Lighting` (search summary of the class page, 2026-12-02).
- Bloom makes `Brightness > 1` particles and Neon glow — tune bloom globally once (Intensity ~0.6–1, Threshold ~0.9–1.5) rather than per effect.

## Code: VfxFactory — effects from typed presets

Builds emitters, beams, trails and template parts from tables. Run it in the Studio command bar or a plugin to bake templates into `ReplicatedStorage.VFX`, or at runtime on the client to build effects on demand.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/VfxFactory.luau
export type Range = number | { number }               -- 5 or {min, max}
export type Curve = number | { { number } }           -- 1 or {{t, v}, {t, v, envelope?}}
export type ColorCurve = Color3 | { { any } }         -- Color3 or {{t, Color3}, ...}

export type EmitterPreset = {
	texture: string,
	emitCount: number?,       -- stored as attribute "EmitCount" for pools
	rate: number?,
	lifetime: Range,
	speed: Range,
	spread: { number }?,      -- {x, y} degrees
	size: Curve,
	transparency: Curve,
	color: ColorCurve,
	lightEmission: number?,
	lightInfluence: number?,
	brightness: number?,
	acceleration: Vector3?,
	drag: number?,
	rotation: Range?,
	rotSpeed: Range?,
	squash: Curve?,
	orientation: Enum.ParticleOrientation?,
	zOffset: number?,
	lockedToPart: boolean?,
	velocityInheritance: number?,
	windAffectsDrag: boolean?,
	flipbook: { layout: Enum.ParticleFlipbookLayout, mode: Enum.ParticleFlipbookMode, fps: number, startRandom: boolean? }?,
	shape: { shape: Enum.ParticleEmitterShape, style: Enum.ParticleEmitterShapeStyle?, inOut: Enum.ParticleEmitterShapeInOut?, partial: number? }?,
	emissionDirection: Enum.NormalId?,
}

local VfxFactory = {}

local function range(r: Range): NumberRange
	if typeof(r) == "number" then
		return NumberRange.new(r)
	end
	local t = r :: { number }
	return NumberRange.new(t[1], t[2] or t[1])
end

local function curve(c: Curve): NumberSequence
	if typeof(c) == "number" then
		return NumberSequence.new(c)
	end
	local keys = {}
	for _, k in c :: { { number } } do
		table.insert(keys, NumberSequenceKeypoint.new(k[1], k[2], k[3] or 0))
	end
	return NumberSequence.new(keys)
end

local function colors(c: ColorCurve): ColorSequence
	if typeof(c) == "Color3" then
		return ColorSequence.new(c)
	end
	local keys = {}
	for _, k in c :: { { any } } do
		table.insert(keys, ColorSequenceKeypoint.new(k[1] :: number, k[2] :: Color3))
	end
	return ColorSequence.new(keys)
end

function VfxFactory.emitter(parent: Instance, name: string, p: EmitterPreset): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Name = name
	e.Texture = p.texture
	e.Rate = p.rate or 0
	e.Enabled = (p.rate or 0) > 0
	e.Lifetime = range(p.lifetime)
	e.Speed = range(p.speed)
	local spread = p.spread or { 0, 0 }
	e.SpreadAngle = Vector2.new(spread[1], spread[2])
	e.Size = curve(p.size)
	e.Transparency = curve(p.transparency)
	e.Color = colors(p.color)
	e.LightEmission = p.lightEmission or 0
	e.LightInfluence = p.lightInfluence or 0
	e.Brightness = p.brightness or 1
	e.Acceleration = p.acceleration or Vector3.zero
	e.Drag = p.drag or 0
	e.Rotation = range(p.rotation or { 0, 360 })
	e.RotSpeed = range(p.rotSpeed or 0)
	if p.squash then
		e.Squash = curve(p.squash)
	end
	e.Orientation = p.orientation or Enum.ParticleOrientation.FacingCamera
	e.ZOffset = p.zOffset or 0
	e.LockedToPart = p.lockedToPart or false
	e.VelocityInheritance = p.velocityInheritance or 0
	e.WindAffectsDrag = p.windAffectsDrag or false
	if p.emissionDirection then
		e.EmissionDirection = p.emissionDirection
	end
	if p.flipbook then
		e.FlipbookLayout = p.flipbook.layout
		e.FlipbookMode = p.flipbook.mode
		e.FlipbookFramerate = NumberRange.new(math.min(p.flipbook.fps, 30))
		e.FlipbookStartRandom = p.flipbook.startRandom or false
	end
	if p.shape then
		e.Shape = p.shape.shape
		e.ShapeStyle = p.shape.style or Enum.ParticleEmitterShapeStyle.Volume
		e.ShapeInOut = p.shape.inOut or Enum.ParticleEmitterShapeInOut.Outward
		e.ShapePartial = p.shape.partial or 1
	end
	e:SetAttribute("EmitCount", p.emitCount or 10)
	e.Parent = parent
	return e
end

function VfxFactory.anchorPart(name: string): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Size = Vector3.one
	part.Transparency = 1
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	return part
end

function VfxFactory.beam(a0: Attachment, a1: Attachment, props: { [string]: any }): Beam
	local b = Instance.new("Beam")
	b.Attachment0 = a0
	b.Attachment1 = a1
	b.Segments = 10
	b.FaceCamera = true
	b.LightInfluence = 0
	for k, v in props do
		(b :: any)[k] = v
	end
	b.Parent = a0.Parent
	return b
end

function VfxFactory.trail(a0: Attachment, a1: Attachment, props: { [string]: any }): Trail
	local t = Instance.new("Trail")
	t.Attachment0 = a0
	t.Attachment1 = a1
	t.Lifetime = 0.15
	t.Enabled = false
	t.LightInfluence = 0
	for k, v in props do
		(t :: any)[k] = v
	end
	t.Parent = a0.Parent
	return t
end

-- Shared presets. Replace textures with your own uploaded ids (grayscale, padded).
local SPARKLE = "rbxasset://textures/particles/sparkles_main.dds"
local SMOKE = "rbxasset://textures/particles/smoke_main.dds"

VfxFactory.presets = {
	Flash = {
		texture = SPARKLE, emitCount = 1, lifetime = 0.08, speed = 0,
		size = { { 0, 2 }, { 1, 5 } }, transparency = { { 0, 0 }, { 1, 1 } },
		color = Color3.new(1, 1, 1), lightEmission = 1, brightness = 3, zOffset = 1,
	} :: EmitterPreset,
	Sparks = {
		texture = SPARKLE, emitCount = 18, lifetime = { 0.15, 0.35 }, speed = { 18, 32 }, spread = { 180, 180 },
		size = { { 0, 0.35 }, { 1, 0 } }, transparency = { { 0, 0 }, { 0.7, 0.1 }, { 1, 1 } },
		color = { { 0, Color3.new(1, 1, 1) }, { 0.3, Color3.fromRGB(255, 200, 90) }, { 1, Color3.fromRGB(255, 120, 30) } },
		lightEmission = 1, brightness = 2, acceleration = Vector3.new(0, -35, 0), drag = 4,
		squash = { { 0, 2 }, { 1, 0.5 } }, orientation = Enum.ParticleOrientation.VelocityParallel,
	} :: EmitterPreset,
	SmokePuff = {
		texture = SMOKE, emitCount = 6, lifetime = { 0.6, 1.1 }, speed = { 2, 5 }, spread = { 180, 180 },
		size = { { 0, 1 }, { 1, 3.5 } }, transparency = { { 0, 0.4 }, { 0.3, 0.55 }, { 1, 1 } },
		color = Color3.fromRGB(70, 70, 75), lightEmission = 0, lightInfluence = 1, drag = 3,
		rotSpeed = { -40, 40 }, acceleration = Vector3.new(0, 2, 0),
	} :: EmitterPreset,
	Embers = {
		texture = SPARKLE, rate = 6, lifetime = { 1.5, 2.5 }, speed = { 1, 3 }, spread = { 30, 30 },
		size = { { 0, 0 }, { 0.15, 0.18 }, { 1, 0 } }, transparency = { { 0, 1 }, { 0.15, 0 }, { 1, 1 } },
		color = Color3.fromRGB(255, 150, 60), lightEmission = 1, brightness = 2,
		acceleration = Vector3.new(0, 3, 0), drag = 1, windAffectsDrag = true,
	} :: EmitterPreset,
}

-- Studio helper: bake a HitSpark template into ReplicatedStorage.VFX (run once from the command bar).
function VfxFactory.bakeHitSpark(folder: Folder)
	local part = VfxFactory.anchorPart("HitSpark")
	local att = Instance.new("Attachment")
	att.Parent = part
	VfxFactory.emitter(att, "Flash", VfxFactory.presets.Flash)
	VfxFactory.emitter(att, "Sparks", VfxFactory.presets.Sparks)
	VfxFactory.emitter(att, "Smoke", VfxFactory.presets.SmokePuff)
	local light = Instance.new("PointLight")
	light.Brightness = 0
	light.Range = 10
	light.Shadows = false
	light.Color = Color3.fromRGB(255, 190, 90)
	light.Parent = part
	part.Parent = folder
end

return VfxFactory
```

### Code: scrolling energy surface

Not run — check before use.

```lua
--!strict
-- Client: animate every Texture tagged "ScrollTexture" (attributes SpeedU, SpeedV in studs/s).
local CollectionService = game:GetService("CollectionService")
local RunService = game:GetService("RunService")

local active: { Texture } = {}
local function add(inst: Instance)
	if inst:IsA("Texture") then
		table.insert(active, inst)
	end
end
local function remove(inst: Instance)
	local i = table.find(active, inst :: any)
	if i then
		table.remove(active, i)
	end
end
for _, t in CollectionService:GetTagged("ScrollTexture") do
	add(t)
end
CollectionService:GetInstanceAddedSignal("ScrollTexture"):Connect(add)
CollectionService:GetInstanceRemovedSignal("ScrollTexture"):Connect(remove)

RunService.PreRender:Connect(function(dt)
	for _, tex in active do
		local su = (tex:GetAttribute("SpeedU") :: number?) or 0.5
		local sv = (tex:GetAttribute("SpeedV") :: number?) or 0
		tex.OffsetStudsU = (tex.OffsetStudsU + su * dt) % tex.StudsPerTileU
		tex.OffsetStudsV = (tex.OffsetStudsV + sv * dt) % tex.StudsPerTileV
	end
end)
```

## Decision guide

| Want | Best tool | Avoid |
|---|---|---|
| Expanding impact ring | Tweened Neon/textured ring mesh | 200-particle disc |
| Explosion | 4×4/8×8 flipbook + sparks + smoke puff + light | Many plain particles |
| Sword swing | Slash arc mesh or Trail between blade attachments | Particles along the blade |
| Laser, tether, lightning | Beam(s) | Stretched parts updated every frame |
| Aura around a character | 1–2 low-rate emitters `LockedToPart` + optional Highlight | 5 emitters at high rate |
| Flowing energy on a shield/portal | Scrolling `Texture` + ForceField/Neon | Particles |
| Selection / hit flash | Highlight (reuse) | Changing every part's colour |
| Ambient magic dust | One emitter per zone, `Rate` 2–5, long life, fade in/out | Global emitters everywhere |

## What great looks like
- [ ] Every effect has a flash, a dominant shape, secondary detail and a residue; peaks in ≤ 100 ms.
- [ ] No square texture edges, no visible repetition (random rotation, start frames, size ranges).
- [ ] Element colours follow one palette; value contrast reads on bright and dark maps.
- [ ] Additive glows use dark-background textures and `LightInfluence 0`; smoke and dust are lit.
- [ ] Effects still read at the lowest graphics level and with flipbooks disabled.
- [ ] All VFX parts are anchored, non-colliding, non-queryable, shadowless.
- [ ] Highlights reused and toggled, not created per hit.
- [ ] Templates are data (presets) and tuned in one place; an AI can change a number without hunting through Studio.

## Worked example 1: fire-element sword in an RPG

1. **Textures:** shared soft circle, spark streak, 4×4 fire flipbook (512×512), slash-gradient strip.
2. **Idle aura on the blade:** attachment pair along the blade; emitter `Embers` (`Rate` 6, `LockedToPart` false, `VelocityInheritance` 0.2) + a fire flipbook emitter (`Rate` 8, `FacingCameraWorldUp`, `FlipbookStartRandom`, lifetime 0.4–0.6) — enabled only when equipped and within 60 studs of the camera.
3. **Swing:** Trail between hilt and tip (`Lifetime` 0.12, `FaceCamera` false, colour `#FFF6D6` → `#FF8A1F` → transparent), enabled between markers.
4. **Hit:** HitSpark template recoloured fire (Flash + Sparks + SmokePuff + light flash), plus a small fire flipbook burst on the target.
5. **Ultimate:** pillar mesh of flame rising + ring shockwave + Bloom tween on the camera for 0.4 s; the caster's screen gets a warm `ColorCorrection` tint 0.2 s.
6. **Tiered:** other players' versions use 60 % emit counts and no post effects ([[VFX and Animation Performance in Roblox]]).

## Worked example 2: simulator collectible sparkle and rarity aura

1. **Collectible orb:** Neon sphere, `Embers`-like motes in the rarity colour (`Rate` 3), a slow bob tween, and a ground glow decal.
2. **Pickup:** client-predicted Flash + 12 sparks + coin-fly UI ([[UI Animation and Juice in Roblox]]); the server confirms the pickup ([[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]]).
3. **Rarity aura on pets:** Legendary/Mythic only — one Disc-shape emitter under the pet (`ShapeStyle Surface`, `ShapeInOut Outward`, slow), plus one shared Highlight outline toggled per hovered pet. Commons get nothing, so rarity means something.
4. **Budget:** at 12 players × 6 pets, only the local player's pets and those within 50 studs show auras.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Default sparkle texture for everything | Instantly "free model" | Small set of custom grayscale textures, recoloured |
| `Rate = 500` for an explosion | Cap is 400 (100 mobile); continuous emission is wrong for a burst | `Emit(n)` once with `Rate = 0` |
| Particles with `LightInfluence = 1` for glows | Looks dull in shade | `LightInfluence 0`, `LightEmission 1`, Brightness 2–4 |
| Smoke with `LightEmission = 1` | Glowing smoke looks fake | `LightEmission 0`, `LightInfluence 1` |
| Transparency 0 → 1 linear on everything | Weak peak | Hold opaque, then fade in the last 30–40 % |
| Same rotation for all particles | Visible repetition | `Rotation` 0–360, `RotSpeed` range |
| Sphere/Cylinder shape on an Attachment | Doesn't display correctly | Parent to a part for those shapes |
| Creating a new Highlight per hit | Geometry rebuild spikes | Reuse and toggle; tween transparency |
| Forgetting `Trail:Clear()` on teleport | Map-wide streak | Clear on teleport/respawn |
| VFX parts left collidable/queryable | Blocks raycasts and players | Set Can* false, Anchored, CastShadow false |

## FAQ

**Q: Flipbook or many particles?**
Flipbook for anything with a defined shape over time (explosion, splash, smoke puff). Particles for scattered detail (sparks, motes).

**Q: Why are my particles invisible on phones?**
Mobile caps `Rate` at 100/s, quality levels reduce counts, and flipbooks can be disabled under memory pressure. Use bursts, bigger shapes and meshes for the core.

**Q: How do I make effects pop like top battlegrounds games?**
White-hot 2-frame flash, Neon mesh shapes, high-contrast colour ramps, Bloom, hitstop and camera shake — plus restraint everywhere else so the moments stand out.

**Q: Can I animate a mesh's texture?**
Use a `Texture` instance and offset it (scrolling) or swap `TextureID` frames sparingly. Animated image containers and sprite-sheet import were announced at RDC 2026 for late 2026 (2D features) — **unverified** release state.

**Q: Beam or Trail for a sword?**
Trail (or a slash mesh). Beams need two fixed attachments and don't leave a history.

**Q: How many emitters per effect?**
3–5 is typical for a hit (flash, sparks, smoke, optional shards), 1–2 for ambient.

## Pitfalls
- **Additive particles on a bright sky disappear** → add a darker, non-additive under-layer or outline.
- **Flipbook bleeding** → add spacing between frames; mip filtering pulls neighbours.
- **Lifetime > 20 s** → silently capped.
- **High `Segments` beams everywhere** → cost; 10 is plenty for straight beams.
- **`LockedToPart` on smoke trails** → smoke drags with the object instead of staying behind.
- **Post effects in `Lighting` for a local moment** → everyone sees it. Parent to the camera.
- **Huge transparent particles filling the screen** → overdraw kills phone FPS.

## Unverified / changes fast
- Full-release status of `ParticleFlipbookLayout.Custom` (client beta announced 2025-10-13; now listed in docs).
- `FlipbookMode` value list (Loop, OneShot, PingPong, Random) — from the enum as commonly documented; check the enum page.
- Sequence keypoint limit (commonly 20).
- Built-in `rbxasset://textures/particles/*` paths across all platforms.
- `ColorGradingEffect` details came from search summaries of the class/enum pages, not a full read.
- RDC 2026 2D features (animated image containers, sprite-sheet import, UI blur) — announced for late 2026.

## Real-world references
- Top battlegrounds and anime fighting games on Roblox lean on Neon mesh shapes, bright flashes and bloom with short durations.
- Creator Store VFX packs commonly ship as attachment + emitter templates with `EmitCount` attributes — the same structure as the VfxFactory output.
- Riot's and Blizzard's published VFX talks (shape language, value contrast, timing) are the industry reference for "readable" effects; the anatomy table follows them.

## Sources
- https://create.roblox.com/docs/effects/particle-emitters — flipbook layouts, 30 fps cap, Rate 400/100 mobile, Lifetime 20 s cap, shapes, orientation, squash, memory notes, images (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/ParticleEmitter — property list, `Emit` default 16 (checked 2026-12-02).
- https://devforum.roblox.com/t/client-beta-optimize-your-particle-animations-with-custom-flipbook-layouts/4005128 — Custom layout, `FlipbookSizeX/Y` 1–64, 2025-10-13 (checked 2026-12-02).
- https://create.roblox.com/docs/effects/beams — Bézier model, texture modes, images (checked 2026-12-02).
- https://create.roblox.com/docs/effects/trails — trail basics (checked 2026-12-02).
- https://create.roblox.com/docs/effects/highlighting — 255 cap, cost model, image (checked 2026-12-02).
- https://create.roblox.com/docs/environment/global-wind — `WindAffectsDrag` + `Drag` (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/enums/TonemapperPreset — `ColorGradingEffect.TonemapperPreset` (search summary, 2026-12-02).

## Related
- [[Animation and VFX in Roblox]]
- [[Combat and Ability VFX Recipes in Roblox]]
- [[Weather, Day-Night and Environment Effects in Roblox]]
- [[VFX and Animation Performance in Roblox]]
- [[UI Animation and Juice in Roblox]]
- [[Building, Terrain and Lighting Workflow]]
- [[Audio and Sound Design on Roblox]]
- [[Game Feel and Juice]]
- [[Free Game Assets & Licences]]
- [[Roblox Development MOC]]
