---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, characters, avatars, vroid, vrm, metahuman, character-creator, mpfb, daz, ready-player-me, threejs, unity, godot, roblox]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Choose a character creator for a game or app and ship its output legally: VRoid Studio and the VRM format (licence fields inside the file), MetaHuman (usable in any engine since 2025, free under US$1M revenue), Reallusion Character Creator 5 (software vs content export licences), MPFB 2/MakeHuman (CC0 assets), Daz (per-item Interactive Licence), Blockbench, Roblox avatars, and what replaced Ready Player Me after its January 2026 shutdown; with VRM loading and licence enforcement in three.js and a Unity mobile-RPG character pipeline."
use-when: ["picking a tool to make humanoid characters or avatars for a game, VTuber app, social app or Roblox experience", "checking whether characters from VRoid, MetaHuman, Character Creator, Daz or MakeHuman can ship in a paid game", "loading user-supplied VRM avatars and respecting their licence fields", "replacing Ready Player Me avatars after the 2026 shutdown", "setting polygon, bone and texture budgets for characters on mobile, PC, web and VR"]
stack: [vroid, vrm, metahuman, character-creator, blender, mpfb, threejs, typescript, unity, csharp, godot, roblox]
level: intermediate
verified: 2026-12-01
---

# Character Creators and Avatar Tools - VRoid, Character Creator, MPFB and Roblox Avatars

Character creators make a rigged humanoid in minutes instead of weeks. The catch is that **each tool has its own rules for what you can ship**: some outputs are yours outright, some need an extra licence per asset, some carry licence terms *inside the file*. This note maps the tools, the licences, the formats and budgets, and the pipelines into engines. Animating them (Mixamo, Cascadeur, mocap) is in [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]]; Roblox's in-game avatar systems are in [[Avatars, Character Customisation and Layered Clothing]] and selling avatar items in [[UGC Item Creation and Selling]].

> [!summary] TL;DR
> - **Anime/stylised: VRoid Studio** (free, pixiv). Exports **VRM** (glTF-based humanoid format, VRM 1.0 export since v1.20). pixiv's guidelines allow commercial use and sale of models made from VRoid's built-in parts unless an item says otherwise; **user-made models carry their own licence fields inside the VRM** that apps must respect.
> - **Realistic: MetaHuman** (Epic): since 2025-06 usable **in any engine** (Unity, Godot) and sellable; free for anyone under **US$1M** revenue as part of the Unreal licence, paid seat above (reported US$1,850/seat/yr, **unverified**); no 5 % royalty when used outside Unreal; AI training on MetaHumans is not allowed. Heavy assets: plan LODs.
> - **Reallusion Character Creator 5**: software price (around US$299 Standard reported, **unverified**; subscriptions added 2026-01) is separate from **content export rights**: Reallusion's content policy limits embedding assets in apps/games to certain licence tiers. Read the content licence before building a game on CC bodies and clothes.
> - **Free and open: MPFB 2** (MakeHuman for Blender; code GPL, bundled assets CC0, so output is shippable), **Blockbench** (blocky/Minecraft/Roblox-style). **Daz**: free app, but **every content item used in a game needs its own Interactive Licence** (creator may not offer one).
> - **Ready Player Me shut down its services on 2026-01-31** after Netflix acquired it (announced 2025-12); its API and SDKs stopped working. Don't build new projects on it; migrate to self-hosted VRM/glTF avatars or another provider after checking its terms.

## Use this note when
- You need player characters, NPCs, avatars for a social/VTuber app, or a mascot.
- You are about to ship characters from a creator tool in a paid product.
- Your app accepts avatar files from users.
- Wrong note? Animations and retargeting → [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]]; modelling from scratch and Roblox export rules → [[3D Modelling & Blender for Roblox]]; 2D characters → [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]]; scanned people → [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]] (needs releases).

Part of [[Tools & Assets MOC]].

---

## The tool map (2026-12)

| Tool | Style | Price | Output rights (summary) | Formats | Best for |
|---|---|---|---|---|---|
| **VRoid Studio** (pixiv) | Anime | Free (Windows/macOS, Steam) | Built-in parts: commercial use and sale allowed unless an item has a special clause (pixiv guidelines, Terms art. 11); your own model licence set in VRM meta | VRM 0.x / 1.0 | VTuber apps, anime games, social avatars |
| **MetaHuman** (Epic) | Realistic | Free < US$1M revenue (Unreal licence); paid seat above | Use in any engine/creative software since 2025-06; may sell MetaHumans; no AI training | UE assets; export via UE/DCC to FBX | Realistic NPCs, cinematics |
| **Character Creator 5** (Reallusion) | Realistic/stylised | Perpetual (~US$299 Standard reported) or subscription (from 2026-01) | Software EULA lets you sell original creations; **content policy** restricts embedding some content in apps/games to higher tiers (**read per asset**) | FBX, OBJ, USD, iAvatar; Unity/Unreal auto-setup | Fast realistic characters with morphs, clothes |
| **MPFB 2** (MakeHuman for Blender) | Realistic-ish | Free | Code GPL; bundled assets CC0 (your exported characters are free to ship) | Blender → FBX/glTF | Free human bases for any engine |
| **MakeHuman 1.x** (standalone) | Realistic-ish | Free | Same CC0 asset principle (**check** per asset pack) | FBX/OBJ/MHX2 | Legacy pipelines |
| **Daz Studio** | Realistic | App free; content paid | **Interactive Licence per item** needed for games/apps; some items have none | FBX via bridges | Renders; games only with licences |
| **Blockbench** | Blocky/low-poly | Free (GPL-3.0) | Output yours | glTF, OBJ, Bedrock/Java | Minecraft-like, Roblox-like, stylised |
| **Roblox avatar** (R15) | Roblox | Free | Roblox Terms; UGC rules | In-platform | Roblox experiences only |
| **Ready Player Me** | Stylised 3D | — | **Shut down 2026-01-31** | (was glTF) | Do not use |
| **Avaturn, Avatar SDK, in-house** | Varies | Varies | **Unverified**; read terms | glTF/VRM | RPM replacements |
| **AI image-to-3D characters** (Meshy, Tripo, others) | Varies | Tiered | Commercial rights depend on plan tier ([[AI Tools for Devs & Artists]]) | glTF/FBX | Placeholders, stylised NPCs |

## Licences: the three patterns

1. **Output is yours outright**: MPFB/MakeHuman CC0 assets, Blockbench, your own models. Ship freely; credit as courtesy.
2. **Tool licence covers output, with conditions**: VRoid (unless special clause), MetaHuman (revenue threshold, no AI training, Epic EULA), Character Creator (software EULA + separate content policy).
3. **Per-asset licence for interactive use**: Daz Interactive Licences, many marketplace clothes/hair, Reallusion content packs. A "render licence" does not cover putting the 3D asset in a game.

Keep a `CREDITS.md` row per character asset: base tool, version, every content pack used, licence tier, proof of purchase ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).

## VRM in practice

**VRM** is a glTF 2.0 extension for humanoid avatars: standard humanoid bone mapping, expressions (blend shapes), look-at, spring bones (hair/cloth physics), first-person settings, MToon toon shader, and **licence metadata**. Versions: VRM 0.x (extension `VRM`) and VRM 1.0 (`VRMC_vrm`, `VRMC_springBone`, `VRMC_materials_mtoon`). Many apps support both; some only 0.x.

### Licence fields inside VRM 1.0 (`VRMC_vrm.meta`)

| Field | Values | What your app must do |
|---|---|---|
| `avatarPermission` | `onlyAuthor`, `onlySeparatelyLicensedPerson`, `everyone` | Who may *perform as* the avatar; block upload by others when `onlyAuthor` unless the uploader is the author |
| `commercialUsage` | `personalNonProfit`, `personalProfit`, `corporation` | Block use in monetised streams/products when not allowed |
| `allowExcessivelyViolentUsage` | bool | Block in violent contexts if false |
| `allowExcessivelySexualUsage` | bool | Same |
| `allowPoliticalOrReligiousUsage` | bool | Same |
| `allowAntisocialOrHateUsage` | bool | Same |
| `creditNotation` | `required`, `unnecessary` | Show author credit when required |
| `allowRedistribution` | bool | Don't let others download/re-share the file if false |
| `modification` | `prohibited`, `allowModification`, `allowModificationRedistribution` | Disable editing/recolouring tools when prohibited |
| `licenseUrl`, `otherLicenseUrl` | URL | Show link |
| `authors`, `name`, `version`, `contactInformation`, `thumbnailImage` | — | Display |

VRM 0.x uses `meta.allowedUserName` (`OnlyAuthor`, `ExplicitlyLicensedPerson`, `Everyone`), `commercialUssageName` (spelled that way in the spec), `violentUssageName`, `sexualUssageName`, `licenseName` (e.g., `Redistribution_Prohibited`, `CC0`, `CC_BY`, `Other`). Field names from the VRM specs (**verify** against the spec version you target).

### VRM tooling
| Target | Library | Licence |
|---|---|---|
| Unity | **UniVRM** (vrm-c) | MIT |
| three.js / web | **@pixiv/three-vrm** | MIT |
| Godot 4 | **godot-vrm** (V-Sekai) | MIT |
| Unreal | VRM4U (community) | MIT (**check**) |
| Blender | VRM Add-on for Blender (saturday06) | MIT/GPL (**check**) |

## Budgets by target

| Target | Triangles (full character) | Bones | Materials | Textures | Blend shapes |
|---|---|---|---|---|---|
| Mobile game (many on screen) | 5k–15k | ≤ 60–75 | 1–2 | 1× 1024 atlas | Face only, few |
| Mobile hero/player | 15k–30k | ≤ 100 | 2–3 | 1024–2048 | 20–50 |
| PC/console NPC | 20k–60k + LODs | 100–200 | 3–6 | 2048 | 50+ |
| PC/console hero / MetaHuman | 60k–200k (LOD0) | 200–800 (face rigs) | many | 2048–4096 | 100+ |
| Web avatar (three.js) | 10k–40k | ≤ 100 | ≤ 4 | 1024–2048 KTX2 | 50 (VRM expressions) |
| Social VR (Quest standalone) | ≤ 20k–70k (platform ranks) | ≤ 90–150 | ≤ 4 | 1024–2048 | as needed |
| Roblox | R15 rig, platform limits on mesh/texture sizes ([[3D Modelling & Blender for Roblox]]) | R15 bones (+ face bones for dynamic heads) | — | 1024 | FACS dynamic heads |

Creator tools default to high counts (MetaHuman, CC5). Use their LOD/optimisation exports (CC "InstaLOD"-style reductions, MetaHuman LODs) or Blender decimation + texture atlasing.

---

## Worked example: a web VTuber/desktop-mascot app that loads user VRMs and respects their licence (three.js + three-vrm)

Goal: an Electron or browser app where users drop their own `.vrm` to use as an animated mascot on stream. The app must (a) load safely, (b) check licence fields, (c) credit authors, (d) block redistribution features when not allowed.

Not run — check before use. three.js r17x, `@pixiv/three-vrm` 3.x (pin exact versions).

```ts
// vrm-loader.ts - safe VRM loading with licence enforcement
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";

export type UsageContext = {
  uploaderIsAuthor: boolean;      // user ticked "I made this avatar" or matches the author account
  monetised: boolean;             // stream has ads/subscriptions, or a commercial product
  corporate: boolean;             // used by a company account
};

export type LicenceDecision =
  | { ok: true; creditText?: string; allowExport: boolean; allowEdit: boolean }
  | { ok: false; reason: string };

const MAX_BYTES = 60 * 1024 * 1024;             // reject giant files before parsing
const MAX_TEXTURE = 4096;

export async function loadVrm(file: File, ctx: UsageContext, scene: THREE.Scene): Promise<{ vrm: VRM; decision: LicenceDecision }> {
  if (file.size > MAX_BYTES) throw new Error("Avatar file is larger than 60 MB");
  const url = URL.createObjectURL(file);
  try {
    const loader = new GLTFLoader();
    loader.register(parser => new VRMLoaderPlugin(parser));
    const gltf = await loader.loadAsync(url);
    const vrm = gltf.userData.vrm as VRM | undefined;
    if (!vrm) throw new Error("Not a VRM file");

    for (const tex of collectTextures(gltf.scene)) {
      const img = tex.image as { width?: number; height?: number } | undefined;
      if ((img?.width ?? 0) > MAX_TEXTURE || (img?.height ?? 0) > MAX_TEXTURE)
        throw new Error("Avatar uses textures larger than 4096 px");
    }

    const decision = decide(vrm, ctx);
    if (!decision.ok) { VRMUtils.deepDispose(vrm.scene); return { vrm, decision }; }

    VRMUtils.removeUnnecessaryVertices(gltf.scene);
    VRMUtils.combineSkeletons(gltf.scene);       // three-vrm 3.x helper (check name in your version)
    VRMUtils.rotateVRM0(vrm);                    // VRM 0.x faces -Z; normalise
    scene.add(vrm.scene);
    return { vrm, decision };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function collectTextures(root: THREE.Object3D): THREE.Texture[] {
  const out = new Set<THREE.Texture>();
  root.traverse(o => {
    const mats = (o as THREE.Mesh).material;
    for (const m of Array.isArray(mats) ? mats : mats ? [mats] : [])
      for (const v of Object.values(m as unknown as Record<string, unknown>))
        if (v instanceof THREE.Texture) out.add(v);
  });
  return [...out];
}

// Handles VRM 1.0 and 0.x meta objects as exposed by three-vrm (metaVersion "1" or "0")
function decide(vrm: VRM, ctx: UsageContext): LicenceDecision {
  const meta = vrm.meta as any;
  const authors: string = meta.metaVersion === "1" ? (meta.authors ?? []).join(", ") : (meta.author ?? "");

  if (meta.metaVersion === "1") {
    if (meta.avatarPermission === "onlyAuthor" && !ctx.uploaderIsAuthor)
      return { ok: false, reason: "This avatar may only be used by its author." };
    if (meta.avatarPermission === "onlySeparatelyLicensedPerson" && !ctx.uploaderIsAuthor)
      return { ok: false, reason: "This avatar needs a separate licence from its author." };
    if (ctx.corporate && meta.commercialUsage !== "corporation")
      return { ok: false, reason: "The licence does not allow corporate use." };
    if (ctx.monetised && meta.commercialUsage === "personalNonProfit")
      return { ok: false, reason: "The licence does not allow monetised use." };
    return {
      ok: true,
      creditText: meta.creditNotation === "required" ? `Avatar "${meta.name}" by ${authors}` : undefined,
      allowExport: meta.allowRedistribution === true,
      allowEdit: meta.modification !== "prohibited",
    };
  }

  // VRM 0.x
  if (meta.allowedUserName === "OnlyAuthor" && !ctx.uploaderIsAuthor)
    return { ok: false, reason: "This avatar may only be used by its author." };
  if (meta.allowedUserName === "ExplicitlyLicensedPerson" && !ctx.uploaderIsAuthor)
    return { ok: false, reason: "This avatar needs a licence from its author." };
  if ((ctx.monetised || ctx.corporate) && meta.commercialUssageName === "Disallow")
    return { ok: false, reason: "The licence does not allow commercial use." };
  return {
    ok: true,
    creditText: authors ? `Avatar "${meta.title ?? meta.name ?? ""}" by ${authors}` : undefined,
    allowExport: meta.licenseName !== "Redistribution_Prohibited",
    allowEdit: true,
  };
}
```

Wiring and UX:
1. **Ask the context** when a user imports: "Did you make this avatar?" and "Will you use it on a monetised stream or for a business?". Store answers per avatar.
2. **Show the licence panel** with name, authors, thumbnail, licence URL and each permission in plain words before the avatar appears.
3. **Credit overlay**: when `creditNotation` is `required`, show "Avatar by …" in the stream credits or a corner badge the user cannot disable.
4. **Export/share buttons** hidden when redistribution is not allowed; never upload the user's VRM to your servers unless they choose to share and the licence allows it.
5. **Animate**: `vrm.update(delta)` each frame for spring bones; expressions via `vrm.expressionManager.setValue("happy", 1)`; look-at via `vrm.lookAt.target`. Retarget Mixamo/BVH animations using three-vrm's humanoid bone mapping ([[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]]).
6. **Security**: VRM/glTF contains no scripts, but large or malformed files can exhaust memory. Parse in a worker where possible, cap sizes, and catch loader errors ([[Privacy, Safety and Prompt Injection Defences]] for general untrusted-input handling).
7. **Performance**: MToon materials and spring bones on many avatars get expensive; cap simultaneous avatars and use `requestAnimationFrame` throttling when hidden.

## Second worked example: characters for a Unity 6 mobile action RPG

Goal: a player character with customisation (5 faces, 6 hairstyles, 12 outfits) and 20 NPC types, running at 60 fps on mid-range phones.

Tool choice:
- **Character Creator 5** is fast for realistic morphs and clothes, but the team must confirm the **content export/embedding tier** for every clothing and hair pack used in a game build. If the content licences are unclear for the budget, switch.
- **MPFB 2** gives free CC0 bases; clothes modelled in Blender or bought with game-use licences.
- **Decision for this project**: MPFB 2 base bodies + custom stylised clothes in Blender (art style is semi-stylised anyway), CC0 skin textures repainted. Zero per-asset licence risk.

Pipeline:
1. **Base**: MPFB 2 → choose a game-engine rig (MPFB offers several skeletons; pick one that maps cleanly to Unity Humanoid) and a low-poly proxy mesh; reduce to ~12k triangles for the body.
2. **Modular parts**: split head, hair, torso, legs, feet as separate skinned meshes on **one shared skeleton**, so outfits swap without rebinding.
3. **Textures**: one 1024 atlas per outfit set; ASTC 6×6 on Android/iOS ([[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]]).
4. **Blend shapes**: 12 face shapes (blink, smile, A/I/U/E/O visemes, angry, surprised) instead of a 100-shape rig.
5. **Export** FBX (Apply Transform, `-Z` forward/`Y` up for Unity), import as **Humanoid**; retarget Mixamo or Cascadeur clips.
6. **Runtime outfit swap**: bake modular parts to one mesh per character at spawn (`SkinnedMeshRenderer` combine, or Unity's mesh combine utilities) to keep draw calls ≤ 3 per character.
7. **LODs**: LOD1 50 %, LOD2 20 % for NPCs; player LOD0 always within 20 m.
8. **Budget check**: 20 NPCs on screen × 6k triangles (LOD1) + player 15k ≈ 135k triangles; fine for mid-range phones in a stylised scene ([[Performance and Profiling in Engines]]).
9. **Credits**: MPFB/MakeHuman assets are CC0; credit MakeHuman as a courtesy; record versions.

Code (Unity runtime: equip an outfit part onto the shared skeleton):

Not run — check before use. Unity 6.

```csharp
// OutfitEquipper.cs - attaches a modular SkinnedMeshRenderer to the character's existing bones
using System.Collections.Generic;
using UnityEngine;

public sealed class OutfitEquipper : MonoBehaviour
{
    [SerializeField] private SkinnedMeshRenderer bodyRenderer;    // the base body, defines the skeleton
    private readonly Dictionary<string, SkinnedMeshRenderer> _slots = new();

    public void Equip(string slot, SkinnedMeshRenderer partPrefab)
    {
        if (_slots.TryGetValue(slot, out var old) && old) Destroy(old.gameObject);

        var boneMap = new Dictionary<string, Transform>();
        foreach (var b in bodyRenderer.bones) boneMap[b.name] = b;

        var go = new GameObject($"{slot}_{partPrefab.name}");
        go.transform.SetParent(transform, false);
        var smr = go.AddComponent<SkinnedMeshRenderer>();
        smr.sharedMesh = partPrefab.sharedMesh;
        smr.sharedMaterials = partPrefab.sharedMaterials;

        var bones = new Transform[partPrefab.bones.Length];
        for (int i = 0; i < bones.Length; i++)
        {
            var name = partPrefab.bones[i].name;
            if (!boneMap.TryGetValue(name, out bones[i]))
                Debug.LogWarning($"Bone {name} missing on base skeleton for {partPrefab.name}");
        }
        smr.bones = bones;
        smr.rootBone = boneMap.TryGetValue(partPrefab.rootBone.name, out var root) ? root : bodyRenderer.rootBone;
        smr.localBounds = bodyRenderer.localBounds;               // avoid culling pops
        smr.updateWhenOffscreen = false;
        _slots[slot] = smr;
    }
}
```

The prefab parts must be skinned to a skeleton with the **same bone names** as the base. Validate this in an `AssetPostprocessor` at import time so broken parts never reach the game.

### Variants in other projects
- **Roblox**: characters are R15 avatars; custom NPCs use R15-compatible rigs from Blender with Roblox's export rules ([[3D Modelling & Blender for Roblox]]); player looks come from `HumanoidDescription` ([[Avatars, Character Customisation and Layered Clothing]]). VRoid/MetaHuman meshes exceed Roblox budgets without heavy reduction, and their licences must still be checked.
- **Godot 4**: VRM via godot-vrm, or MPFB → glTF directly (Godot's glTF import is first-class).
- **Social app / Discord Activity**: VRM or glTF avatars in a web view; enforce VRM licences exactly as above ([[Discord Activities, User Apps and the Embedded App SDK]]).

---

## Ready Player Me migration (for projects that used it)
1. Assume all RPM URLs and the avatar API are gone (shutdown 2026-01-31 per Netflix/RPM announcements).
2. If you cached users' avatar `.glb` files, check RPM's terms for your right to keep serving them (**unverified**); otherwise ask users to recreate.
3. Offer an in-app creator (VRoid-style parts, or your own modular glTF parts) or VRM upload with licence checks.
4. Keep the avatar **skeleton contract** stable (bone names, humanoid mapping) so animations survive the provider change.

## What great looks like (acceptance checklist)
- [ ] Every character asset has a credits row: tool, version, content packs, licence tier, proof.
- [ ] No per-item-licensed content (Daz, Reallusion packs, marketplace hair) ships without the game/interactive licence.
- [ ] Triangle, bone, material and texture budgets met per target, with LODs.
- [ ] One shared skeleton per character family; modular parts validated at import.
- [ ] User-supplied avatars: size caps, licence-field enforcement, credit display, no silent re-hosting.
- [ ] Humanoid mapping verified with a test animation set (idle, walk, run, jump, wave).
- [ ] Faces read well at gameplay distance (expressions tested on device).

## Common AI mistakes

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| "Use Ready Player Me for avatars" | Shut down 2026-01 | VRM/glTF self-hosted or another provider after checking terms |
| Assuming Daz content is game-ready because you bought it | Needs Interactive Licence per item | Buy per item or choose CC0/own assets |
| Treating Character Creator's software licence as covering all content | Content policy is separate | Check content tier for embedding in games |
| "MetaHumans only work in Unreal" | Out of date since 2025-06 | Any engine allowed; check revenue threshold |
| Ignoring VRM licence fields on user uploads | Breaches creators' terms | Enforce `avatarPermission`, `commercialUsage`, credits |
| Shipping 150k-triangle characters on mobile | Frame rate and memory | Budgets + LODs |
| Separate skeleton per outfit | Animation breaks, draw calls | One shared skeleton |
| Using AI-generated characters without checking plan tier | Rights depend on tier | [[AI Tools for Devs & Artists]] |
| Scanning a real person for a character without a release | Personality/data-protection law | Written release, or use a creator tool |

## FAQ
- **Can I sell VRoid models?** pixiv's guidelines allow selling and commercial use of models built from VRoid's provided parts unless an item carries a special clause; models made by others follow their own licence.
- **VRM 0.x or 1.0?** Support both on import; export 1.0 unless your target platform only reads 0.x.
- **Can I use MetaHumans in a Unity mobile game?** Licensing allows it (since 2025-06); performance needs aggressive LODs and texture reduction. Check the current MetaHuman licence page for thresholds.
- **Is MakeHuman output really free?** Its bundled assets are CC0, so exported characters are yours; third-party MakeHuman asset packs have their own licences.
- **Can I put Roblox avatars in another game?** No; Roblox content stays on Roblox under its terms.
- **Can my app let users import Daz characters?** Only users who hold suitable licences may do so for personal use; you should not host or redistribute them.
- **What about VRChat?** VRChat uses its own avatar SDK in Unity; VRM avatars are converted (VRM → Unity → VRChat SDK) and must respect the VRM licence.

## Pitfalls
- **Bone naming drift** between tool versions breaks retargeting; pin tool versions per project.
- **Scale**: VRoid exports in metres, some tools in centimetres; Unity Humanoid expects ~1.6–1.8 m.
- **MToon on mobile**: outline passes double draw calls; use a lighter toon shader for crowds.
- **Hair cards and transparency**: sorting artefacts; use alpha-to-coverage or dithered alpha on mobile.
- **Facial blend shapes** don't survive aggressive decimation; reduce body and clothes first.
- **Licence changes**: tool terms change (Reallusion 2026 subscriptions, MetaHuman 2025); record the terms date when you used the tool.

## Decision guide

| If you are building… | Pick | Why |
|---|---|---|
| A VTuber, desktop-mascot or anime social app | VRoid Studio + VRM import with licence checks | Free, huge user base, licence fields in the file |
| A realistic single-player game in Unreal | MetaHuman | Best realism, free under the revenue threshold |
| A realistic game in Unity or Godot | MetaHuman (with heavy LODs) or Character Creator (after checking content tiers) or MPFB | Licence and performance trade-off |
| A mobile game with many characters | MPFB or own stylised models | Free, CC0, easy to keep low-poly |
| A blocky or voxel game | Blockbench | Matches the style, output yours |
| A Roblox experience | Roblox avatars + Blender R15 rigs | Platform rules |
| Quick placeholders | AI image-to-3D (check tier) or MPFB | Speed |
| Renders and marketing art only | Daz (render licence) | Large content library; no game use without Interactive Licences |

## Quick reference

| Item | Value |
|---|---|
| VRM file | glTF 2.0 binary (`.vrm`) with `VRMC_vrm` (1.0) or `VRM` (0.x) extension |
| VRM 1.0 licence keys | `avatarPermission`, `commercialUsage`, `creditNotation`, `allowRedistribution`, `modification`, usage flags |
| VRM 0.x licence keys | `allowedUserName`, `commercialUssageName`, `violentUssageName`, `sexualUssageName`, `licenseName` |
| VRM libraries | UniVRM (Unity, MIT), @pixiv/three-vrm (web, MIT), godot-vrm (Godot, MIT) |
| MetaHuman | Any engine since 2025-06; free under US$1M revenue |
| MakeHuman/MPFB assets | CC0 (bundled) |
| Daz in games | Interactive Licence per content item |
| Ready Player Me | Services ended 2026-01-31 |
| Mobile character budget | 5k–30k triangles, ≤ 75–100 bones, 1–3 materials |

## Checklist
- [ ] Tool chosen with its licence tier written down (date, version, threshold).
- [ ] Every content pack (hair, clothes, skins) has a game/interactive licence or is CC0/own work.
- [ ] Shared skeleton and naming contract documented; import validator in place.
- [ ] Budgets per platform met; LODs generated and checked.
- [ ] User avatar uploads: size caps, licence enforcement, credit display, no re-hosting without permission.
- [ ] Credits file updated.

## Unverified / changes fast
- Character Creator 5 current price and exact content-policy tiers for game embedding.
- MetaHuman paid seat price above US$1M (US$1,850 reported) and the full scope of the EULA.
- VRoid Studio Terms articles beyond the guidelines summary.
- VRM meta field names in the exact spec version you target; three-vrm 3.x helper names.
- Daz Interactive Licence prices (per item, creator-chosen).
- Avaturn/Avatar SDK terms as RPM replacements; whether RPM-era cached avatars may still be served.
- Social VR platform polygon/bone rank limits.

## Real-world references
- Specs and libraries: VRM specification (vrm-c on GitHub), UniVRM, @pixiv/three-vrm, godot-vrm, VRM Add-on for Blender; MPFB 2 docs; MetaHuman licence page. See [[Official Documentation Directory]] and [[Reference Repos - Godot, Unity and Indie Games]].
- Neighbouring notes: [[Avatars, Character Customisation and Layered Clothing]] (Roblox), [[UGC Item Creation and Selling]], [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] (character stats).

## Sources
- vroid.com/en/studio/guidelines and VRoid notices (commercial use of provided parts unless special clause; VRM 1.0 export v1.20.0, re-enabled v1.20.2; via search summary, 2026-12-01).
- developer.vroid.com VRM conditions of use (VRM 1.0 licence fields incl. political/religious and antisocial/hate usage; 2026-12-01).
- metahuman.com/license and cgchannel.com 2025-06-04 (any engine, sellable, free under US$1M, no 5 % royalty outside Unreal; via search summary, 2026-12-01). digitalproduction.com 2025-06-05 (US$1,850 seat, no AI training; unverified).
- reallusion.com plans, EULA and content policy; cgchannel.com 2026-01-12 (subscriptions; content policy limits embedding to higher tiers; via search summary, 2026-12-01).
- daz3d.com Interactive Licenses page (required for games/apps; creator decides per item; via search summary, 2026-12-01).
- techcrunch.com 2025-12-19 and others (Netflix acquired Ready Player Me; services wind down 2026-01-31; via search summary, 2026-12-01).

## Related
- [[Tools & Assets MOC]] · [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] · [[3D Modelling & Blender for Roblox]]
- [[Avatars, Character Customisation and Layered Clothing]] · [[UGC Item Creation and Selling]] · [[AI Tools for Devs & Artists]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Free Game Assets & Licences]] · [[Photogrammetry and 3D Scanning Tools - RealityScan, Meshroom, Polycam and Gaussian Splats]]
- [[Texture Compression and GPU Texture Formats - BC7, ASTC, KTX2 and Basis Universal]]
