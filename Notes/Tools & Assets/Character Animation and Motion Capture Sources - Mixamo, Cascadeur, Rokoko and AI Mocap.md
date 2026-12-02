---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, animation, mocap, retargeting, mixamo, cascadeur, rokoko, roblox, godot, unity, blender]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Where 3D character animation comes from in 2026 (Mixamo, Cascadeur, Rokoko Studio and Vision, Move AI, Blender, marketplace packs, Roblox Animation Editor and Animation Capture), with checked prices, commercial-use terms, a retargeting pipeline into Godot, Unity and Roblox R15, and scripts to batch-clean mocap."
use-when: ["finding animations for a 3D game character without an animator", "choosing between Mixamo, keyframing in Cascadeur/Blender and video or suit mocap", "retargeting animations to a Godot, Unity or Roblox R15 rig", "checking whether animation sources can be used in a paid game or trained on", "cleaning foot sliding, jitter and root motion in mocap clips"]
stack: [blender, python, godot, gdscript, unity, csharp, roblox, luau, fbx, gltf]
level: intermediate
verified: 2026-12-01
---

# Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap

Where to *get* character motion: libraries, keyframe tools with physics help, video-based AI mocap and suit mocap, plus the retargeting and clean-up steps that make borrowed motion look like it belongs to your character. Engine-side playback (state machines, blend trees, IK at runtime) is in [[Animation in Engines]]; Roblox-specific playback is in [[Animation and VFX in Roblox]]; modelling and rigging basics for Roblox are in [[3D Modelling & Blender for Roblox]].

> [!summary] TL;DR
> - **Fastest legal start: Mixamo** (free, royalty-free for commercial games per Adobe's FAQ; you must not redistribute the raw character/animation files, and the 2022 Adobe FAQ excludes training ML models). Great for prototypes and many shipped indies; everyone recognises the default clips, so edit them.
> - **Best value for keyframing: Cascadeur** (Free = non-commercial and export only to `.casc`; **Indie US$96/year** with a **US$100,000** revenue/funding cap; **Pro US$396/year**, checked 2026-12-01). Physics-assisted posing and AutoPhysics make keyframe action read well fast.
> - **Video mocap:** **Rokoko Vision** (free Starter: 30 s/month of video processing, unlimited FBX export; Basic $12/month, Plus $28, Pro $70) and **Move AI Move One** (Starter $18/month for 60 credits; credits burn per second of footage). Expect clean-up work; use for gestures, idles, emotes, dances, not frame-tight combat.
> - **Pipeline:** one humanoid skeleton per project → retarget in **Blender** (or the engine's retargeter: Unity Humanoid, Godot `BoneMap` + `SkeletonProfileHumanoid`) → fix root motion and foot contacts → export FBX/glTF → engine. Roblox needs **R15** bone names and an animation owned by the experience's owner.
> - **Licences:** record the source per clip. Marketplace packs (Fab, Unity Asset Store) are licensed per seat/project; **never upload other creators' Roblox animations** as your own.

## Use this note when
- A 3D game needs walk/run/jump/attack/emote animations and there is no dedicated animator.
- You are choosing between a library, keyframing and mocap for a specific set of clips.
- Animations from one rig must play on another (Mixamo → Roblox R15, mocap → Unity Humanoid, Unity pack → Godot).
- Clips slide, jitter, pop at loop points or move the character in the wrong direction.

Read something else when:
- 2D sprites and bone-based 2D → [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]].
- Animation state machines, blend spaces, runtime IK → [[Animation in Engines]].
- Roblox Animator, priorities, replication, emotes → [[Animation and VFX in Roblox]] and [[Avatars, Character Customisation and Layered Clothing]].
- AI tools that *generate* meshes and animations from prompts → [[AI Tools for Devs & Artists]].
- Movement code (accel, coyote time, dash) → [[Character Movement Abilities in Roblox]] and [[Game Feel and Juice]].

## Source map (checked 2026-12-01 unless marked)

### Libraries and ready-made clips

| Source | Price | Commercial use | Formats | Best for | Watch out |
|---|---|---|---|---|---|
| **Mixamo** (Adobe) | Free with an Adobe ID | Royalty-free in personal, commercial and non-profit projects including games (Adobe Mixamo FAQ). 2022 Adobe community FAQ: no redistribution of **raw** files (e.g. in engine templates or asset packs), no use to **train ML models** | FBX (with/without skin), 30/60 fps, "In Place" option | Locomotion, generic combat, idles, dances for prototypes and small games | Very recognisable; the auto-rigger expects a T-pose humanoid; bone names `mixamorig:*`; Adobe has called it a preview service for years, so keep local copies |
| **Fab** / **Unity Asset Store** / **Unreal Marketplace legacy packs** | Free to paid per pack | Per pack licence (Fab Standard Licence, Unity Asset Store EULA); usually any number of games, **no resale of raw files** | FBX, engine packages | Genre packs (sword and shield, rifle, zombie), root-motion sets | Unity Asset Store licences are per seat and tied to Unity (porting to other engines depends on the pack, see [[Free Game Assets & Licences]]) |
| **ActorCore** (Reallusion) | Paid per motion/pack (**unverified** 2026 prices) | Royalty-free for games per their licence (**unverified** details) | FBX, iClone | Realistic mocap for cinematics | Higher price; check seat terms |
| **Quaternius / Kenney / KayKit animated characters** | Free | CC0 | glTF, FBX | Stylised low-poly characters with built-in clips | Limited clip sets; consistent style is the point |
| **CMU Graphics Lab Motion Capture Database** | Free | Free to use; the database asks for credit (**unverified** exact wording 2026) | BVH (via conversions), ASF/AMC | Huge variety of raw mocap for research and reference | Raw, noisy, old skeleton; heavy clean-up needed |
| **Roblox Creator Store animations and emotes** | Free / Robux | Only usable in Roblox under Roblox terms | Roblox assets | Roblox-only experiences | Animations must be owned by the experience owner to play; don't re-upload others' work |

### Keyframe tools

| Tool | Price (2026-12-01) | Commercial terms | Strength | Weakness |
|---|---|---|---|---|
| **Blender** (Action Editor, NLA, Rigify, Pose Library) | Free | GPL tool; your animations are yours | Full control, free retargeting add-ons, scripting | Steeper for physics-feeling action |
| **Cascadeur** | **Free** (non-commercial, `.casc` only, 300 frames, 120 joints), **Indie** US$96/yr or US$19/mo (under US$100,000 revenue or funding, all export formats), **Pro** US$396/yr or US$49/mo, **Teams** 2–6 seats | Free is non-commercial; Indie capped; Pro unlimited | AutoPosing, AutoPhysics (fixes balance and arcs), Video Mocap import, fast combat keyframes | GBP prices on the plans page differ from the USD FAQ; confirm at checkout |
| **Roblox Animation Editor** | Free (in Studio) | Roblox only | Native R15/R6 keyframes, events, priorities | Basic curve tools |
| **Roblox Animation Capture** | Free (in Studio) | Roblox only | Body/face capture from video or webcam into the Animation Editor (**unverified**: current feature names and limits) | Clean-up needed; quality varies |
| **Moon Animator 2** (community plugin) | Plugin pricing **unverified** | Roblox only | Pro-style keyframing for Roblox, camera and rig animation | Third-party plugin: review before trusting, see [[Free Models, Plugins and Backdoors - Staying Safe]] |
| **Maya / MotionBuilder / 3ds Max** | Autodesk subscription (Maya Indie available in some countries, **unverified** 2026 price) | Commercial with valid licence | Industry standard | Cost |

### Mocap from video (AI)

| Service | Plans (2026-12-01) | What you get | Commercial | Notes |
|---|---|---|---|---|
| **Rokoko Vision** (in Rokoko Studio) | **Starter free**: 30 s/month video processing, 5 Text-to-Motion clips/month into Studio, unlimited FBX export, no BVH/CSV, 1-month cloud storage. **Basic** $12/mo ($10 annual): 600 s/month. **Plus** $28/mo ($20 annual): 3,000 s. **Pro** $70/mo ($50 annual): 15,000 s. Enterprise from $100–150/mo | Single- and dual-camera video mocap, Text-to-Motion, retargeting in Studio | Check Rokoko's terms of service per plan (**unverified** wording) | Pricing page listed conflicting annual figures in two places on 2026-12-01 |
| **Move AI Move One** | **Starter** $18/mo + VAT (60 credits), **Standard** $48/mo (180), **Plus** $225/mo (240), **Advanced** $490/mo (700); free users get one-time credits that don't expire; monthly credits expire. Credit cost per second depends on model (docs list 6–12 credits/s for single-camera models) | iPhone single-camera capture → FBX/BVH | Per Move AI terms (**unverified**) | Free videos limited to 30 s, paid to 60 s per clip; Move Pro (multi-camera) is custom-priced |
| **DeepMotion Animate 3D**, **Plask**, **QuickMagic** | Free tiers + subscriptions (**unverified** 2026 prices) | Browser video → FBX/BVH/GLB | Check each tier; free tiers often non-commercial or watermarked | Compare on one test clip before paying |
| **Cascadeur Video Mocap** | In paid tiers (**unverified** limits) | Video → editable Cascadeur keys | As Cascadeur plan | Output is keyframes, easier to polish |

### Suit and hardware mocap

| Option | Price | Notes |
|---|---|---|
| **Rokoko Smartsuit Pro II + Smartgloves** | Hardware prices not shown on the pricing page (2026-12-01); "Indie Bundles" advertised | Inertial suit; no cameras; drift and magnetic interference need clean-up |
| **Sony mocopi**, **Xsens/Movella**, **Perception Neuron** | Consumer to pro (**unverified** prices) | mocopi is cheap but low fidelity; Xsens is studio-grade |
| **Optical studio hire** | Per day (**unverified**) | Best quality for big productions; overkill for indies |

## Decision guide

| If… | Then… |
|---|---|
| Prototype or game jam | Mixamo + "In Place" clips; replace later |
| Stylised action game, small budget | Cascadeur Indie for signature moves; Mixamo for background locomotion |
| Realistic idles, gestures, dances, emotes | Rokoko Vision or Move One video mocap, then clean in Blender/Cascadeur |
| Roblox battlegrounds or obby | Roblox Animation Editor (or Moon Animator) on R15; import Blender/Cascadeur keys via FBX for heavy work |
| Lots of NPC crowds | Library packs + retarget to one skeleton; vary playback speed and offsets |
| Fighting game with frame data | Keyframe (Cascadeur/Blender); mocap timing is too soft for frame-exact hits |
| VTuber or social avatar app | Real-time face/body tracking SDKs, not this note (see [[Voice and Vision Features]]) |
| Want to train an in-house motion model | Don't use Mixamo or most marketplace clips; use your own captures or explicitly licensed datasets |

## The pipeline

### 1. Pick one canonical skeleton
- **Godot/Unity/Unreal:** a humanoid with standard names (Mixamo-style or UE Mannequin-style). Unity maps any humanoid via the **Humanoid Avatar**; Godot maps via **`BoneMap` with `SkeletonProfileHumanoid`** in the import dialog.
- **Roblox:** **R15** (15 body parts, Motor6D joints). Imported custom rigs must match R15 names to use Roblox's default animations and emotes; the Avatar Setup tool can convert a mesh to an R15 rig (see [[Avatars, Character Customisation and Layered Clothing]]).

### 2. Retarget
- **Blender:** Rokoko's free Blender retargeting add-on, Auto-Rig Pro (paid), or bone constraints + bake. Keep the target rig's rest pose the same (A-pose vs T-pose mismatches cause shoulder/arm offsets).
- **Unity:** set both source and target rigs to **Humanoid**; Mecanim retargets automatically. Check **Foot IK** on the state to reduce sliding.
- **Godot 4:** in the import dialog for each animation FBX/glTF, add a `BoneMap` using `SkeletonProfileHumanoid`, enable **Retarget → Remove Tracks** for unmapped bones, and save animations to an `AnimationLibrary` resource.

### 3. Clean up
| Problem | Fix |
|---|---|
| Foot sliding | Lock feet in contact frames (Cascadeur fulcrum points, Blender IK + bake, Unity Foot IK) |
| Jitter in video mocap | Low-pass/Butterworth filter on curves (Blender **Smooth Keys** / Graph Editor "Butterworth Smooth"; Rokoko Studio filters) |
| Pop at loop point | Match first and last poses; cyclic F-curve modifier, then bake |
| Character drifts when "In Place" was wanted | Zero the root/hips X/Z translation (script below) or export "In Place" |
| Root motion needed but hips carry the motion | Move hips translation to a root bone (Blender script or engine "root motion from hips" option) |
| Fingers frozen | Add a hand pose layer (fist/relaxed) or use glove data |
| Too floaty / too realistic for stylised characters | Increase spacing contrast: hold key poses, cut in-betweens, add anticipation and overshoot ([[Game Feel and Juice]]) |

### 4. Export
- **FBX** for Unity and Roblox; **glTF (.glb)** for Godot and the web. 30 fps is enough for most game clips; Roblox animations play at the keyframe timings you author.
- One clip per file *or* one file with named actions; be consistent so import scripts can find clips by name.

## Code

### Blender: batch-convert Mixamo FBX clips to clean, in-place glTF actions

Not run — check before use (Blender 4.x/5.x Python; operator names can change between versions).

```python
# mixamo_batch.py — run: blender -b -P mixamo_batch.py -- in_dir out_dir
import bpy, sys, os

argv = sys.argv[sys.argv.index("--") + 1:]
IN_DIR, OUT_DIR = argv[0], argv[1]
os.makedirs(OUT_DIR, exist_ok=True)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def strip_prefix(arm):
    for b in arm.data.bones:
        if b.name.startswith("mixamorig:"):
            b.name = b.name[len("mixamorig:"):]

def make_in_place(action, hips="Hips"):
    # zero horizontal hips translation; keep vertical (Y up in Mixamo FBX -> Z in Blender)
    for fc in action.fcurves:
        if fc.data_path == f'pose.bones["{hips}"].location' and fc.array_index in (0, 1):
            first = fc.keyframe_points[0].co[1] if fc.keyframe_points else 0.0
            for kp in fc.keyframe_points:
                kp.co[1] = first
                kp.handle_left[1] = first
                kp.handle_right[1] = first

for fn in sorted(os.listdir(IN_DIR)):
    if not fn.lower().endswith(".fbx"):
        continue
    clear()
    bpy.ops.import_scene.fbx(filepath=os.path.join(IN_DIR, fn), automatic_bone_orientation=True)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    strip_prefix(arm)
    act = arm.animation_data.action
    name = os.path.splitext(fn)[0].lower().replace(" ", "_")
    act.name = name
    make_in_place(act)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, name + ".glb"),
        export_format="GLB",
        export_animations=True,
        export_skins=True,
    )
    print("exported", name)
```

Renaming bones after import breaks the F-curve paths in some cases; if clips come out empty, rename via a mapping on the target armature instead, or retarget with constraints and bake.

### Unity 6: import animation FBX as Humanoid with loop settings

Not run — check before use.

```csharp
// Assets/Editor/MocapImport.cs
using UnityEditor;
using UnityEngine;

public sealed class MocapImport : AssetPostprocessor
{
    void OnPreprocessModel()
    {
        if (!assetPath.StartsWith("Assets/Art/Animations/")) return;
        var mi = (ModelImporter)assetImporter;
        mi.animationType = ModelImporterAnimationType.Human;
        mi.avatarSetup = ModelImporterAvatarSetup.CopyFromOther;
        mi.sourceAvatar = AssetDatabase.LoadAssetAtPath<Avatar>("Assets/Art/Characters/Hero/HeroAvatar.asset");
        mi.importMaterials = false;
        mi.resampleCurves = true;
        mi.animationCompression = ModelImporterAnimationCompression.Optimal;
    }

    void OnPreprocessAnimation()
    {
        if (!assetPath.StartsWith("Assets/Art/Animations/")) return;
        var mi = (ModelImporter)assetImporter;
        var clips = mi.defaultClipAnimations;
        foreach (var c in clips)
        {
            bool loop = c.name.Contains("idle") || c.name.Contains("walk") || c.name.Contains("run");
            c.loopTime = loop;
            c.loopPose = loop;
            c.lockRootRotation = true;     // bake rotation into pose
            c.lockRootHeightY = true;      // bake vertical into pose
            c.keepOriginalPositionXZ = false;
        }
        mi.clipAnimations = clips;
    }
}
```

### Roblox: load and play imported animations safely (Luau)

Not run — check before use. Animation IDs must belong to the experience owner (user or group) or be Roblox-owned, or they will not load in live servers.

```lua
--!strict
-- AnimationSet (client): preloads and plays named animations on the local character.
local Players = game:GetService("Players")
local ContentProvider = game:GetService("ContentProvider")

local IDS: {[string]: string} = {
	punch_1 = "rbxassetid://0", -- replace with your uploaded IDs
	punch_2 = "rbxassetid://0",
	dash = "rbxassetid://0",
}

local AnimationSet = {}
local tracks: {[string]: AnimationTrack} = {}

function AnimationSet.load(character: Model)
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid
	local animator = humanoid:WaitForChild("Animator") :: Animator
	local anims = {}
	for name, id in IDS do
		local a = Instance.new("Animation")
		a.Name = name
		a.AnimationId = id
		table.insert(anims, a)
		local track = animator:LoadAnimation(a)
		track.Priority = Enum.AnimationPriority.Action
		tracks[name] = track
	end
	ContentProvider:PreloadAsync(anims)
end

function AnimationSet.play(name: string, speed: number?): AnimationTrack?
	local t = tracks[name]
	if not t then return nil end
	t:Play(0.05, 1, speed or 1) -- short fade for snappy combat
	return t
end

Players.LocalPlayer.CharacterAdded:Connect(AnimationSet.load)
if Players.LocalPlayer.Character then AnimationSet.load(Players.LocalPlayer.Character) end

return AnimationSet
```

Hit timing should come from **animation events/markers** (`track:GetMarkerReachedSignal("hit")`) on the client for effects, while the server validates hits independently ([[Combat, Hitboxes and Server Authority]]).

### Godot 4: play a retargeted library with blending

Not run — check before use.

```gdscript
extends CharacterBody3D
@onready var anim: AnimationPlayer = $Model/AnimationPlayer

func _ready() -> void:
	# library saved from the import dialog as res://anims/humanoid.res
	anim.add_animation_library("hum", load("res://anims/humanoid.res"))
	anim.play("hum/idle")

func _physics_process(_dt: float) -> void:
	var speed := Vector2(velocity.x, velocity.z).length()
	var target := "hum/idle" if speed < 0.1 else ("hum/walk" if speed < 4.0 else "hum/run")
	if anim.current_animation != target:
		anim.play(target, 0.15)  # 0.15 s cross-fade
```

## In-place or root motion?

| Question | In-place clips + code movement | Root motion clips |
|---|---|---|
| Who decides where the character goes? | Code (physics, input, network) | The animation |
| Multiplayer / server authority | **Preferred**: server simulates movement; animation only decorates | Hard: server must replay animation curves or trust the client |
| Roblox | **Default**: Humanoid moves the character; animations play in place | Not supported as a general system; avoid |
| Precise footwork (melee lunges, climbing, vaulting) | Feet may slide unless speed matches | Feet plant correctly |
| Tuning speed | Change a number | Re-author or scale the clip |
| Typical choice | Platformers, shooters, Roblox, most online games | Single-player melee, cinematic traversal |

A common hybrid: in-place locomotion driven by code, root motion only for short committed actions (dodge roll, finisher), with the server (if any) applying the same displacement from a table rather than from the curve.

## Retargeting troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Arms point down/up wrongly | A-pose vs T-pose rest mismatch | Match rest poses or set the retarget's rest pose explicitly |
| Character shrinks/grows or sinks | Hip height or scale differs | Retarget with height compensation; fix import scale (cm vs m) |
| Twisted forearms | Twist bones missing on one rig | Map twist bones or add twist correction constraints |
| Feet go through the floor | Different ankle/ball proportions | Foot IK pass after retarget; adjust ground offset |
| Fingers curl strangely | Finger bone axes differ | Exclude fingers from retarget, apply hand poses instead |
| Clip plays but character slides away | Root motion baked into hips | Make in-place (script above) or enable root motion intentionally |
| Unity: "Avatar is not valid" | Missing required humanoid bones | Configure the Avatar mapping by hand in the rig tab |
| Godot: tracks missing after retarget | Unmapped bones removed | Check `BoneMap`; keep tracks for extra bones you need |
| Roblox: animation doesn't play in live game | Asset owned by another account/group | Re-upload under the experience owner |

## Quick reference: minimum clip lists per genre

Plan the clip list before sourcing anything; it decides whether a library is enough or keyframing is needed.

| Genre | Minimum clips | Usually sourced from | Hard part |
|---|---|---|---|
| Third-person adventure | idle (2 variants), walk, run, sprint, jump start/loop/land, fall, turn-in-place L/R, interact, hurt, die | Mixamo or a locomotion pack, retargeted | Turns and transitions without foot sliding |
| Roblox obby / simulator | Default Roblox Animate script covers walk/run/jump/climb/swim; add emotes, celebrate, collect, hatch | Roblox defaults + Animation Editor | Making custom clips match default Roblox timing |
| Battlegrounds / brawler | 4–5 hit combo, heavy, dash (4 directions), block, parry, stun, knockback, getup, 2–4 ultimates | Keyframe (Cascadeur, Moon Animator, Blender) | Readable anticipation and hit frames |
| Shooter | idle/aim/walk/run per weapon class, reload per weapon, ADS, crouch, slide, hit reacts | Pack + additive aim offsets | Upper/lower body layering and IK hands |
| Horror | walk, creep, crouch, hide, peek, flashlight idle, scare reacts; monster chase, attack, search | Mocap (acting) + keyframe monster | Monster readability in darkness |
| Social / roleplay | sit (chair, floor), lean, wave, dance set, emote wheel (8–16), carry, phone, eat | Video mocap + library | Prop alignment (hands on objects) |
| Mobile casual 3D | idle, run, win, lose, 3–4 action clips | Library or stylised keyframe | Small screen means exaggerated poses |

## Animation budgets (rules of thumb, measure on target devices)

| Platform | Animated humanoids on screen | Bones per character | Clip sample rate | Notes |
|---|---|---|---|---|
| Roblox (mobile-heavy audience) | 20–40 R15 characters typical in busy servers | R15 (15 parts) + optional face bones | Authored keyframes; keep events sparse | Stop tracks you don't need; avoid one `Animator` per decorative NPC when a looping static pose will do |
| Godot 4 desktop | 50–100 with `AnimationTree` | 50–70 | 30 fps import, compression on | Use `AnimationPlayer` alone for crowds; skip IK for distant NPCs |
| Unity mobile | 15–30 skinned characters | ≤ 40 bones, 2–4 weights per vertex | 30 fps, Optimal compression | GPU skinning on; Animator culling "Cull Update Transforms" |
| Unity desktop | 100+ with LOD | 60–80 | 30 fps | Animation LOD: lower update rate for distant characters |
| Web (three.js) | 10–30 | ≤ 60 | 30 fps glTF | Use `AnimationMixer` per character; share clips across instances |

## What great looks like (acceptance checklist)
- [ ] One skeleton standard per project; every clip retargeted to it and named `verb_variant` (`run_forward`, `attack_heavy_2`).
- [ ] Loops are seamless (first and last pose equal); no foot sliding visible at normal camera distance.
- [ ] Root motion policy decided (in-place + code movement, or root motion) and consistent across clips.
- [ ] Attacks have readable anticipation, contact and recovery; hit frames marked with events, not guessed timings.
- [ ] Clips trimmed (no T-pose frame at the start), compressed, and only the needed bones keyed.
- [ ] Source and licence recorded per clip in `CREDITS.md` (Mixamo, pack name + licence, mocap service + plan + date).
- [ ] Roblox: all animation assets owned by the experience owner; priorities set (Core/Idle/Movement/Action).
- [ ] No clips from libraries whose terms forbid AI training are used in any training dataset.

## Worked example: Roblox battlegrounds combat set
**Project:** a Roblox battlegrounds game with an R15 character, 4-hit combo, dash, block, two ultimates.

1. **Keyframing:** combo and ultimates keyed in **Moon Animator** or the Roblox Animation Editor directly on an R15 dummy at 60 fps; anticipation 2–4 frames, contact frame held 2 frames, recovery 8–12 frames.
2. **Dash and block:** Cascadeur Indie for the dash (AutoPhysics gives a believable lean), exported FBX → imported on an R15 rig via the Animation Editor's FBX import.
3. **Emotes for the lobby:** Rokoko Vision on phone footage (free Starter is enough for 30 s/month; Basic for more), retargeted in Blender to R15 names, cleaned with smoothing, imported.
4. **Upload:** all published under the **group** that owns the experience. Markers `hit`, `vfx_start`, `sound` added in the editor.
5. **Code:** the client plays tracks and spawns effects on markers; the server runs its own timing window and hitbox checks (never trusts client hit claims).
6. **Credits:** `CREDITS.md` lists "Lobby emotes: Rokoko Vision Basic, captured 2026-12, cleaned in-house".

## Second worked example: Unity 6 mobile action game with mixed sources
**Project:** a third-person mobile brawler; one programmer, one 3D artist.

1. **Locomotion:** Mixamo walk/run/strafe "In Place" + a marketplace root-motion pack for turns; both imported as **Humanoid** with the `MocapImport` postprocessor.
2. **Signature attacks:** Cascadeur Indie (team revenue < US$100,000); exported FBX at 30 fps.
3. **Cutscene idles:** Move One Starter for a month of captures, then cancelled; clips cleaned in Blender.
4. **Optimisation:** generic rig clips stripped of finger curves for enemies; `Optimal` compression; mobile LOD for 30+ enemies uses a cheaper 2-bone IK for feet only on the hero.
5. **Licence audit:** Mixamo raw FBX files kept out of the shipped mod kit (raw redistribution not allowed); marketplace pack licence checked for Unity-only use; noted Cascadeur Indie cap to upgrade to Pro if revenue passes US$100,000.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Saying Mixamo clips may be redistributed in an asset pack or template | Not allowed for raw files; ship them only inside the built game |
| Recommending Cascadeur Free for a commercial game | Free is non-commercial and only exports `.casc` |
| Retargeting between A-pose and T-pose rigs without fixing rest pose | Match rest poses or use a retargeter that compensates |
| Playing Roblox animations uploaded by another account in a group game | Upload under the owner of the experience |
| Treating video mocap as final | Budget clean-up: filtering, foot locks, loop fixes |
| Using root motion and code-driven movement on the same clip | Pick one policy per clip |
| Animating at 60 fps everywhere "for quality" | 30 fps keys are usually fine; it's spacing, not key count, that sells motion |
| Using marketplace clips to train a motion model | Most licences forbid or don't grant it; check first |

## FAQ
**Is Mixamo safe to use in a commercial game in 2026?** Adobe's FAQ still says royalty-free for commercial projects including games. The limits are on redistributing raw files and (per the 2022 FAQ) ML training. Keep a dated copy of the terms and local backups of the clips.

**Is video mocap good enough?** For idles, conversations, dances and emotes, yes after clean-up. For tight combat timing, keyframe.

**Which is cheaper long term: Cascadeur or a Rokoko suit?** For a solo dev, Cascadeur Indie (US$96/year) plus occasional video mocap is far cheaper than suit hardware.

**Can Roblox play animations made for Mixamo rigs?** Only after retargeting to R15 names and proportions, then importing to the Animation Editor and uploading.

**What about AI text-to-motion?** Rokoko includes Text-to-Motion clips in its plans; other generators exist. Treat output like any mocap: retarget, clean, and check the plan's commercial terms ([[AI Tools for Devs & Artists]]).

## Pitfalls
- **Scale mismatch** (centimetres vs metres) makes root motion move 100× too far. Fix import scale once in the pipeline.
- **Euler flips** in exported rotations cause spins between keys. Use quaternion interpolation in the engine or Blender's "Discontinuity (Euler) Filter".
- **Different hip heights** between rigs make feet float. Retarget with height compensation or adjust the hips curve.
- **Clips start with a T-pose frame**, causing a one-frame pop. Trim frame 0.
- **Additive layers authored on the wrong reference pose** look broken. Author additive clips against the same base pose the engine uses.
- **Animation priority conflicts in Roblox** (a Movement-priority run overriding an Action attack). Set priorities explicitly.

## Unverified / changes fast
- Mixamo: Adobe FAQ wording confirmed via search on 2026-12-01; the raw-file and ML-training limits come from a 2022 Adobe community FAQ and an unanswered August 2026 question asks whether it still applies.
- Cascadeur: USD prices from the FAQ; GBP prices on the plans page differ (£4–£37/month range).
- Rokoko: pricing page showed two different annual figures for Basic/Plus/Pro.
- Move AI: Move One tiers from official docs; Move Pro and Teams pricing not confirmed.
- DeepMotion, Plask, QuickMagic, ActorCore, Moon Animator 2, Maya Indie prices: **unverified**.
- Roblox Animation Capture feature names and limits: **unverified** for 2026-12.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Godot demo projects (3D platformer) and Unity samples with animation controllers.
- [[Reference Repos - Roblox and Luau]] — community animation handlers.
- [[Architecture Case Studies - Games and Roblox]] — how bigger games structure animation and netcode.
- Mixamo: https://www.mixamo.com · Cascadeur plans: https://cascadeur.com/plans · Rokoko pricing: https://www.rokoko.com/pricing · Move AI docs: https://docs.move.ai

## Sources
- Adobe Mixamo FAQ (royalty-free commercial use incl. games, free) via search results for https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html, and Adobe community FAQ 2022 (raw file redistribution, ML training) https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775 — 2026-12-01 (direct page fetch returned 403).
- Cascadeur plans and FAQ https://cascadeur.com/plans — tiers, revenue cap, export limits, fetched 2026-12-01.
- Rokoko pricing https://www.rokoko.com/pricing — Starter/Basic/Plus/Pro/Enterprise and limits, fetched 2026-12-01.
- Move AI Move One pricing and credits https://docs.move.ai/knowledge/move-one-pricing and https://docs.move.ai/knowledge/move-ai-pricing-plans-credits — via search 2026-12-01.
- Unity Humanoid, Godot BoneMap/SkeletonProfileHumanoid, Roblox Animator and marker APIs: documentation known up to 2026, not re-fetched.

## Related
- [[Animation in Engines]] · [[Animation and VFX in Roblox]] · [[3D Modelling & Blender for Roblox]] · [[Avatars, Character Customisation and Layered Clothing]]
- [[Combat, Hitboxes and Server Authority]] · [[Game Feel and Juice]] · [[Game Feel Implementation in Godot, Unity and Unreal]]
- [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]] · [[Free Game Assets & Licences]] · [[AI Tools for Devs & Artists]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Tools & Assets MOC]]
- [[Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars]] — where the characters come from and their licences (added 2026-12-01)
