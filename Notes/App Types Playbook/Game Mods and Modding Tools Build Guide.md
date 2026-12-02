---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, modding, gaming]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build game mods and modding tools the legal way: picking a loader per engine (BepInEx 5/6, MelonLoader, Fabric, NeoForge, UE4SS), Harmony patches, Steam Workshop uploads via ISteamUGC, mod.io and Nexus Mods APIs, Thunderstore packages, EULA and anti-cheat limits (single-player/offline only), and modding-tool product ideas."
use-when: ["writing a mod for a single-player Unity, Unreal or Minecraft game", "building a mod packager, uploader or template tool", "adding Steam Workshop upload to your own game or tool", "integrating mod.io or Nexus Mods into an app", "checking whether a mod idea is allowed by the game's EULA and anti-cheat"]
stack: [csharp, dotnet, harmony, bepinex, melonloader, java, fabric, neoforge, steamworks]
level: intermediate
---

# Game Mods and Modding Tools Build Guide

> [!summary] TL;DR
> - **Only mod single-player or offline games, or games whose rules allow it.** Never build anything that gives an edge in multiplayer, touches anti-cheat, or bypasses DRM. If a game has kernel anti-cheat, don't mod it at all.
> - **Pick the loader by engine:** Unity Mono → **BepInEx 5.4 (LTS)**; Unity IL2CPP → **BepInEx 6 bleeding edge** or **MelonLoader**; Minecraft Java → **Fabric** or **NeoForge**; Unreal → the game's official modkit, or **UE4SS** for single-player; games with built-in support → their **Workshop / mod.io** route first.
> - Code changes are done with **Harmony** patches (prefix/postfix) on game methods. Keep patches small and log every one.
> - **Modding tools** (packagers, uploaders, config editors, template generators, mod managers) are often a better product than mods: they're legal, reusable across games, and sellable.
> - Uploads go through official APIs: **ISteamUGC** (Steam Workshop), **mod.io REST**, **Thunderstore** packages, **Nexus Mods** (register your app). Never rehost other people's files.

## Use this note when
- You want to write a mod, or a tool that helps people make, pack, upload or manage mods.
- Wrong note? Mod **managers** (staging, deploy, undeploy, save backups) are in [[Game-Adjacent Tools Build Guide]]. Steam Web API and library files are in [[Steam Tools Build Guide]]. Making your own game moddable is in [[Plugin and Extension Architectures]] and [[Unity 6 Crash Course]].
- Always read [[Anti-Cheat Compatibility Checklist]] and [[Overlays, FPS Counters and Anti-Cheat Safety]] before touching a game with online modes.

Part of [[App Types Playbook MOC]].

---

## The boundary (read before writing code)

| Allowed (build it) | Not allowed (never build) |
|---|---|
| Mods for **single-player or offline** games | Anything used in **competitive or ranked multiplayer** |
| Games that **officially support** mods (Workshop, mod.io, modkits, official mod folders) | Games whose EULA or ToS **forbid** modding or reverse engineering |
| Co-op mods where **every player** installs the same mod and the game or community accepts it | Mods that change what **other players** see or get without their consent |
| Quality-of-life, UI, content, translation, accessibility mods | Aimbots, ESP/wallhacks, speed hacks, item duping, economy exploits |
| Reading the game's own config/data files | Bypassing **DRM**, licence checks, launchers or **anti-cheat** |
| Distributing **your own code** and assets you made | Redistributing the game's DLLs, assets or other modders' work |

Rules of thumb:
- **Kernel anti-cheat present** (EAC, BattlEye, Vanguard, Ricochet and similar) → don't inject anything, not even into single-player modes. Some games ship EAC in "offline" modes too. Ban risk and legal risk both land on your users.
- **Read the EULA** and any "mod policy" page. Many studios publish one (some allow mods but forbid selling them). If it's silent, treat paid mods as not allowed.
- **Minecraft:** mods are allowed, but Mojang's usage guidelines limit how you can charge (from memory, **unverified** — read the current Minecraft Usage Guidelines before selling anything).
- **Bethesda / Paradox / CD Projekt style games** have official modkits and mod pages. Use them.

---

## Decision guide

| Game / situation | Use | Language |
|---|---|---|
| Unity game, `<Game>_Data\Managed\Assembly-CSharp.dll` exists (Mono) | **BepInEx 5.4.x** (stable, LTS) + HarmonyX | C# (`netstandard2.0`/`net46` style) |
| Unity game with `GameAssembly.dll` + `il2cpp_data` (IL2CPP) | **BepInEx 6 bleeding edge** (Il2CppInterop) or **MelonLoader** | C# against generated proxy assemblies |
| Game already has a Thunderstore community | BepInEx (match what that community uses) + Thunderstore package | C# |
| Minecraft Java, lightweight, fast updates | **Fabric** (Fabric Loader + Fabric API, Mixins) | Java 21 |
| Minecraft Java, big content mods, Forge heritage | **NeoForge** | Java 21 |
| Unreal Engine single-player game, no modkit | **UE4SS** (Lua scripts, C++ mods), pak mods | Lua / C++ |
| Game with official modkit or editor | The official tool, always | Whatever it uses |
| Your **own** game | Expose a mod API + Steam Workshop or mod.io | C# / C++ |
| You want to **sell** something | A **modding tool** (packager, editor, manager), not a paid mod | C# WPF / CLI |

How to tell Mono from IL2CPP: Mono games have `Managed\Assembly-CSharp.dll`; IL2CPP games have `GameAssembly.dll` and `il2cpp_data\Metadata\global-metadata.dat`.

---

## Scaffold commands

Not run — check before use.
```powershell
# BepInEx plugin templates (feed URL and template names from memory - unverified)
dotnet new install BepInEx.Templates::2.0.0-be.4 --nuget-source https://nuget.bepinex.dev/v3/index.json
dotnet new bep5plugin -n MyQoLMod -T net46 -U 2022.3.21
dotnet build -c Release

# Fabric: use the generator at https://fabricmc.net/develop/template/ then
./gradlew build          # output in build/libs/

# NeoForge: clone the MDK from https://github.com/NeoForgeMDKs, then
./gradlew runClient
```

## Folder layout (a BepInEx mod and its packager)

Not run — check before use.
```text
MyQoLMod/
  src/MyQoLMod/                # the plugin project
    Plugin.cs
    Patches/HudPatches.cs
    MyQoLMod.csproj            # references game DLLs from a local path, never committed
  lib/                         # .gitignore'd: Assembly-CSharp.dll, UnityEngine*.dll (copy from your own install)
  package/                     # Thunderstore layout
    manifest.json
    icon.png                   # 256x256
    README.md
    BepInEx/plugins/MyQoLMod/MyQoLMod.dll
  tools/pack.ps1               # builds, copies, zips
```

Never commit or ship the game's DLLs. Use the community **reference-assembly** packages where they exist (publicised/stripped stubs on the BepInEx NuGet feed), or point `HintPath` at the user's own install through an environment variable.

---

## Minimal working example 1: BepInEx 5 plugin with config and a Harmony patch

Not run — check before use.
```csharp
using BepInEx;
using BepInEx.Configuration;
using BepInEx.Logging;
using HarmonyLib;

namespace MyQoLMod;

[BepInPlugin(PluginGuid, PluginName, PluginVersion)]
public class Plugin : BaseUnityPlugin
{
    public const string PluginGuid = "com.yourname.myqolmod";
    public const string PluginName = "My QoL Mod";
    public const string PluginVersion = "1.0.0";

    internal static ManualLogSource Log = null!;
    internal static ConfigEntry<float> StaminaMultiplier = null!;
    private Harmony? _harmony;

    private void Awake()
    {
        Log = Logger;
        StaminaMultiplier = Config.Bind("General", "StaminaMultiplier", 1.5f,
            new ConfigDescription("Stamina drain is divided by this value.",
                new AcceptableValueRange<float>(1f, 5f)));

        _harmony = new Harmony(PluginGuid);
        _harmony.PatchAll(typeof(Plugin).Assembly);
        Log.LogInfo($"{PluginName} {PluginVersion} loaded; patched {_harmony.GetPatchedMethods().Count()} methods.");
    }

    private void OnDestroy() => _harmony?.UnpatchSelf();
}

// "PlayerStamina" and "Drain" are placeholders: find real names with a decompiler (ILSpy/dnSpyEx) on YOUR copy.
[HarmonyPatch("PlayerStamina", "Drain")]
static class StaminaPatch
{
    // Prefix runs before the original. Changing __0 (first arg) by ref lowers the drain amount.
    static void Prefix(ref float __0)
    {
        __0 /= Plugin.StaminaMultiplier.Value;
    }
}
```
Config lands in `BepInEx\config\com.yourname.myqolmod.cfg`. Logs go to `BepInEx\LogOutput.log` (path from memory).

## Minimal working example 2: MelonLoader mod (IL2CPP-friendly)

Not run — check before use.
```csharp
using MelonLoader;

[assembly: MelonInfo(typeof(MyMelon.Core), "My Melon Mod", "1.0.0", "YourName")]
[assembly: MelonGame("StudioName", "GameName")]   // must match the game's company/product names

namespace MyMelon;

public class Core : MelonMod
{
    private MelonPreferences_Entry<bool> _showFps = null!;

    public override void OnInitializeMelon()
    {
        var cat = MelonPreferences.CreateCategory("MyMelon");
        _showFps = cat.CreateEntry("ShowFps", true);
        LoggerInstance.Msg("Loaded.");
    }

    public override void OnSceneWasLoaded(int buildIndex, string sceneName)
        => LoggerInstance.Msg($"Scene {sceneName} ({buildIndex})");
}
```
MelonLoader bundles HarmonyX, so `HarmonyInstance.PatchAll()` works the same way (**unverified** for the current version).

## Minimal working example 3: Fabric mod entry point

Not run — check before use.
```json
{
  "schemaVersion": 1,
  "id": "myqolmod",
  "version": "1.0.0",
  "name": "My QoL Mod",
  "environment": "client",
  "entrypoints": { "client": ["com.yourname.myqolmod.MyQoLModClient"] },
  "depends": { "fabricloader": ">=0.16.0", "minecraft": "~1.21", "fabric-api": "*" },
  "license": "MIT"
}
```

Not run — check before use.
```java
package com.yourname.myqolmod;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class MyQoLModClient implements ClientModInitializer {
    public static final Logger LOG = LoggerFactory.getLogger("myqolmod");

    @Override
    public void onInitializeClient() {
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            // client-side only; keep server-affecting logic out of client mods
        });
        LOG.info("My QoL Mod ready");
    }
}
```
`"environment": "client"` keeps it off servers. Server mods on multiplayer servers are fine **when the server owner installs them**; that's the server's choice, not a cheat.

---

## Key APIs and concepts

| Thing | What it does | Notes |
|---|---|---|
| **Harmony / HarmonyX** | Runtime method patching: Prefix, Postfix, Transpiler, Finalizer | MIT licence. Transpilers (IL edits) break on every game update; prefer postfixes |
| `__instance`, `__result`, `__0..__n` | Harmony special parameters | Names must match exactly |
| `[HarmonyPatch(typeof(T), nameof(T.M))]` | Typed patch target | Use typed form when you reference the game DLL |
| BepInEx `Config.Bind` | Per-mod `.cfg` file | Users can edit with ConfigurationManager mods |
| **Il2CppInterop** | Generates proxy assemblies for IL2CPP games | First launch is slow while it generates |
| **Mixins** (Fabric/NeoForge) | Inject into Minecraft methods at bytecode level | `@Inject(method = "...", at = @At("HEAD"))` |
| **UE4SS** | Lua scripting and C++ mods for Unreal games | Single-player only; check the game's rules |
| **Unity Asset Bundles** | Ship new models/textures | Build with the **same Unity version** as the game |

---

## Steam Workshop uploads (your own game or a tool for it)

Workshop items are created through the **Steamworks `ISteamUGC`** interface, by a process running with the game's App ID and a logged-in Steam user. Flow:
1. `CreateItem(appId, k_EWorkshopFileTypeCommunity)` → wait for `CreateItemResult_t`. If `m_bUserNeedsToAcceptWorkshopLegalAgreement` is true, open the item page so the user accepts the Workshop agreement (the item stays hidden until they do).
2. `StartItemUpdate(appId, publishedFileId)` → handle.
3. `SetItemTitle`, `SetItemDescription`, `SetItemContent(folder)`, `SetItemPreview(image)`, `SetItemTags`, `SetItemVisibility`.
4. `SubmitItemUpdate(handle, changeNote)` → wait for `SubmitItemUpdateResult_t`; poll `GetItemUpdateProgress` for a progress bar.

From C#, use **Steamworks.NET** (thin wrapper, MIT) or **Facepunch.Steamworks** (async-friendly, MIT).

Not run — check before use.
```csharp
// Facepunch.Steamworks - API shape from memory, unverified. Requires steam_api64.dll next to the exe
// and Steam running with a user who owns the app.
using Steamworks;
using Steamworks.Ugc;

SteamClient.Init(480 /* replace with YOUR app id; 480 = Spacewar test app */);
try
{
    var result = await Editor.NewCommunityFile
        .WithTitle("My Map Pack")
        .WithDescription("Three new maps.")
        .WithContent(new DirectoryInfo(@"C:\mods\MyMapPack\content"))
        .WithPreviewFile(@"C:\mods\MyMapPack\preview.png")
        .WithTag("Maps")
        .WithPublicVisibility()
        .SubmitAsync(new Progress<float>(p => Console.Write($"\r{p:P0}")));

    Console.WriteLine(result.Success
        ? $"\nPublished {result.FileId}. Needs legal agreement: {result.NeedsWorkshopAgreement}"
        : $"\nFailed: {result.Result}");
}
finally { SteamClient.Shutdown(); }
```

For CI or batch uploads, **SteamCMD** supports `workshop_build_item <file.vdf>` with a VDF describing `appid`, `publishedfileid`, `contentfolder`, `previewfile`, `title`, `changenote` (from memory, **unverified**). The uploading account must own the app.

You can only upload to games that **enable Workshop** and allow your tool. For other people's games, a Workshop **uploader** helper is only legal if it uses their official SDK route (usually the game's own editor does this).

## mod.io

- Cross-platform mod hosting used by many games (PC, console, VR). The **game must be on mod.io** and the developer chooses what's allowed.
- **REST API v1.** Read endpoints take an `api_key` query value; write actions use an OAuth 2 bearer token for the user. Base URL has been `https://api.mod.io/v1`, with newer per-game hosts like `https://g-{game_id}.modapi.io/v1` (from memory, **unverified**).
- Typical calls: `GET /games/{game_id}/mods` (filter, sort), `GET /games/{game_id}/mods/{mod_id}/files`, `POST /games/{game_id}/mods/{mod_id}/subscribe`.
- SDKs: C++ SDK, Unity plugin, Unreal plugin (names and versions **unverified**). Keep your API key in config/env (`MODIO_API_KEY`), never in a public repo.

## Nexus Mods

- Biggest PC mod site. Public **API v1** at `https://api.nexusmods.com/v1/` with the user's personal `apikey` header; apps should use Nexus **SSO** so users never paste keys (from memory, **unverified**). A newer GraphQL API exists (**unverified** scope).
- **Register your application** with Nexus before shipping; follow their rate limits and terms. Direct download links for free (non-Premium) users go through the website's `nxm://` handler flow, not straight API downloads (from memory, **unverified**).
- Your tool should handle `nxm://` links ([[Windows Paths Registry and Protocol Handlers Reference]]).

## Thunderstore packages

A Thunderstore package is a zip with `manifest.json`, `icon.png` (256×256), `README.md` and the mod files laid out as they'd sit under the BepInEx folder.

Not run — check before use.
```json
{
  "name": "MyQoLMod",
  "version_number": "1.0.0",
  "website_url": "https://github.com/yourname/MyQoLMod",
  "description": "Lower stamina drain, configurable. Single-player only.",
  "dependencies": ["BepInEx-BepInExPack-5.4.2100"]
}
```
Upload through the website or the **Thunderstore CLI (tcli)** with a service-account token stored as an env var (`TCLI_AUTH_TOKEN`, name from memory, **unverified**). Dependency strings are `Namespace-Name-Version`.

---

## Packaging script (build, pack, zip)

Not run — check before use.
```powershell
param([string]$Version = "1.0.0")
$ErrorActionPreference = "Stop"
dotnet build src/MyQoLMod -c Release
$out = "package/BepInEx/plugins/MyQoLMod"
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item src/MyQoLMod/bin/Release/*/MyQoLMod.dll $out -Force

$manifest = Get-Content package/manifest.json -Raw | ConvertFrom-Json
$manifest.version_number = $Version
$manifest | ConvertTo-Json -Depth 5 | Set-Content package/manifest.json -Encoding utf8

$zip = "dist/MyQoLMod-$Version.zip"
New-Item -ItemType Directory -Force dist | Out-Null
Compress-Archive -Path package/* -DestinationPath $zip -Force
Write-Host "Built $zip"
```

## Updates
- Mods break on **game updates**. Pin the game build you tested in your README and changelog ("tested on build 1234567").
- Prefer **postfix patches and public methods**; avoid transpilers and private fields where possible.
- Mod managers (r2modman, Vortex, Modrinth app, CurseForge app) handle updates for users. Your job is clean **SemVer** and honest changelogs ([[Versioning, Changelogs and Release Notes]]).
- Tools you ship (packagers, editors) use normal app updates ([[Auto-Update Options]]).

## Licences
- Harmony: MIT. BepInEx: LGPL-2.1. MelonLoader: Apache-2.0. Fabric Loader/API: Apache-2.0. NeoForge: LGPL-2.1 (all from memory, **unverified** — check each repo).
- Your mod: MIT or similar is normal and helps the community. The **game's code and assets are never yours** to ship. See [[Open Source, Closed Source and Licences]].

---

## Modding tools as a product (where the money is)

Paid mods are risky (EULAs, platform rules, community backlash). Tools that help modders are not.
- **Mod template generator**: pick game → generates a project with the right loader, references and a working sample patch.
- **One-click packager/uploader**: validates `manifest.json`, icon size, SemVer and dependencies, then uploads to Thunderstore, mod.io or Workshop via the official APIs.
- **Config editor**: reads BepInEx `.cfg` / MelonPreferences / TOML and gives a friendly UI with search and presets.
- **Mod manager** with profiles and clean undeploy (see [[Game-Adjacent Tools Build Guide]]).
- **Patch-breakage checker**: after a game update, loads the game assembly with `System.Reflection.Metadata` (no execution) and reports which patched methods disappeared or changed signature.

## Feature ideas for this type
1. **"Will my mods break?" report** after game updates, from build IDs plus a method-signature diff (inspired by Vortex's update warnings).
2. **Load-order and conflict view** listing which mods patch the same method (from Mod Organizer 2's conflict tab).
3. **Profile sharing via code**: a short code that recreates a mod list from source links only (r2modman profile codes).
4. **Safe-mode launch**: start the game with all mods disabled in one click (like Minecraft launchers' vanilla profile).
5. **In-game config UI generator** from `ConfigEntry` definitions (BepInEx ConfigurationManager).
6. **Crash log explainer**: parse `LogOutput.log`, name the mod in the stack trace (like Minecraft crash assistants).
7. **Workshop item dashboard**: subscribers, ratings, comments for your items via the official Steam Web API ([[Steam Tools Build Guide]]).
8. **Template marketplace**: free templates, paid "pro" generator features ([[Free vs Pro Feature Splits]]).
9. **Translation mod helper**: extract UI strings to a CSV for translators, re-import as a mod (XUnity.AutoTranslator style, manual translations only).
10. **Changelog generator** from git tags into Thunderstore/Nexus/mod.io description formats.

## Good existing examples to study
- **BepInEx**, **MelonLoader**, **HarmonyX** docs and source.
- **r2modman / Thunderstore Mod Manager**: profiles, dependency resolution.
- **Modrinth App** and **Prism Launcher**: Minecraft instance and mod management.
- **Vortex** and **Mod Organizer 2**: staging, conflicts.
- **UE4SS** docs: how Unreal single-player modding is structured.
- **Steamworks UGC docs**: the reference upload flow.

## Worked example
**Build a small real one end to end: `patchcheck`, a "will my mods break?" CLI.** After a game update it opens your mod DLLs and the game's `Assembly-CSharp.dll` **without running either**, reads every `[HarmonyPatch]` target, and reports which target types or methods no longer exist. It is a modding *tool* (legal, reusable, sellable as part of a bigger manager) and works for any BepInEx 5 / Mono game.

1. `dotnet new console -n PatchCheck` then `dotnet add package System.Reflection.MetadataLoadContext` and `dotnet add package System.CommandLine`.
2. Build a resolver that can see the game's `Managed` folder, the mod folder and the .NET runtime folder.
3. For each mod DLL, read custom attributes whose type name is `HarmonyLib.HarmonyPatch`, collect `(typeName, methodName)` pairs from constructor arguments (both the `typeof(T), "Name"` and `"TypeName", "Name"` forms; class-level plus method-level attributes combine).
4. Look each pair up in the game assembly. Report OK / MISSING TYPE / MISSING METHOD, exit code 1 if anything is missing.
5. Run it against `<Game>\BepInEx\plugins` after every game patch; wire it into your mod manager later.

Not run — check before use.
```csharp
// Program.cs
using System.CommandLine;
using System.Reflection;
using System.Runtime.InteropServices;

var gameOpt = new Option<DirectoryInfo>("--game") { Description = "Game folder (contains <Game>_Data)", Required = true };
var modsOpt = new Option<DirectoryInfo>("--mods") { Description = "Folder of mod DLLs, e.g. BepInEx\\plugins", Required = true };
var root = new RootCommand("patchcheck - find Harmony patches whose targets vanished after a game update");
root.Options.Add(gameOpt); root.Options.Add(modsOpt);

root.SetAction(pr =>
{
    var game = pr.GetValue(gameOpt)!; var mods = pr.GetValue(modsOpt)!;
    var managed = game.EnumerateDirectories("*_Data").Select(d => Path.Combine(d.FullName, "Managed")).FirstOrDefault(Directory.Exists);
    if (managed is null) { Console.Error.WriteLine("No <Game>_Data\\Managed folder: IL2CPP game or wrong path."); return 2; }

    var paths = Directory.GetFiles(managed, "*.dll")
        .Concat(Directory.GetFiles(mods.FullName, "*.dll", SearchOption.AllDirectories))
        .Concat(Directory.GetFiles(RuntimeEnvironment.GetRuntimeDirectory(), "*.dll"))
        .GroupBy(Path.GetFileName).Select(g => g.First());          // first copy of each name wins
    using var mlc = new MetadataLoadContext(new PathAssemblyResolver(paths), "mscorlib");

    var gameAsm = mlc.LoadFromAssemblyPath(Path.Combine(managed, "Assembly-CSharp.dll"));
    int missing = 0;
    foreach (var dll in Directory.GetFiles(mods.FullName, "*.dll", SearchOption.AllDirectories))
    {
        Assembly modAsm;
        try { modAsm = mlc.LoadFromAssemblyPath(dll); } catch (BadImageFormatException) { continue; }
        Type[] types;
        try { types = modAsm.GetTypes(); } catch (ReflectionTypeLoadException e) { types = e.Types.Where(t => t is not null).ToArray()!; }

        foreach (var t in types)
        {
            var (clsType, clsMethod) = Read(t.GetCustomAttributesData());
            var targets = new List<(string? Type, string? Method)>();
            if (clsType is not null || clsMethod is not null) targets.Add((clsType, clsMethod));
            foreach (var m in t.GetMethods(BindingFlags.Static | BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.DeclaredOnly))
            {
                var (mt, mm) = Read(m.GetCustomAttributesData());
                if (mt is not null || mm is not null) targets.Add((mt ?? clsType, mm ?? clsMethod));
            }
            foreach (var (typeName, methodName) in targets.Distinct())
            {
                if (typeName is null || methodName is null) continue;   // partial attribute, filled in elsewhere
                var target = gameAsm.GetType(typeName) ?? gameAsm.GetTypes().FirstOrDefault(x => x.Name == typeName);
                string status = target is null ? "MISSING TYPE"
                    : target.GetMember(methodName, BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic).Length == 0
                        ? "MISSING METHOD" : "ok";
                if (status != "ok") missing++;
                Console.WriteLine($"{status,-15} {Path.GetFileName(dll)}  {typeName}.{methodName}  (patch class {t.Name})");
            }
        }
    }
    Console.Error.WriteLine(missing == 0 ? "All patch targets found." : $"{missing} patch target(s) missing.");
    return missing == 0 ? 0 : 1;
});
return root.Parse(args).Invoke();

static (string? Type, string? Method) Read(IList<CustomAttributeData> attrs)
{
    string? type = null, method = null;
    foreach (var a in attrs.Where(a => a.AttributeType.FullName == "HarmonyLib.HarmonyPatch"))
        foreach (var arg in a.ConstructorArguments)
        {
            if (arg.Value is Type ty) type = ty.FullName;                 // typeof(PlayerStamina)
            else if (arg.Value is string s) { if (type is null && method is null && a.ConstructorArguments.Count > 1) type = s; else method = s; }
        }
    return (type, method);
}
```
Run it:

Not run — check before use.
```powershell
dotnet run -- --game "D:\SteamLibrary\steamapps\common\SomeGame" --mods "D:\SteamLibrary\steamapps\common\SomeGame\BepInEx\plugins"
```
Limits to state in the README: it cannot see patches created in code with `harmony.Patch(AccessTools.Method(...))`, overloads are not compared by signature, and IL2CPP games need the generated interop assemblies instead of `Managed`. It only reads files the user already owns and never executes game code, so it stays well inside [[Anti-Cheat Compatibility Checklist]].

## What great looks like (acceptance bar)
| Area | Bar for a mod | Bar for a modding tool |
|---|---|---|
| Install | Works when installed by the common managers (r2modman/Thunderstore, Vortex, MO2, Prism/Modrinth) and by hand; README has 3-step manual install | One-click install of loader + dependencies, or clear instructions |
| Game updates | Checks the game version/build on load; if unsupported, logs a clear warning and disables risky patches instead of crashing | Detects game updates and flags mods that may break |
| Config | Generated config file with comments and defaults; in-game config UI if the ecosystem has one (e.g. BepInEx ConfigurationManager, Mod Menu for Fabric) | Settings validated, presets shareable |
| Logging | Every log line prefixed with the mod name; patches logged on load; no log spam per frame | Logs bundled into a "support zip" button |
| Compatibility | Declares dependencies and incompatibilities in the manifest; uses the ecosystem's shared APIs instead of re-patching the same methods | Shows conflicts before deploying |
| Uninstall | Removing the mod leaves saves loadable (no hard dependency on mod-only data, or a documented migration) | Undeploy restores the game exactly |
| Performance | No measurable FPS cost when idle; no allocations in per-frame patches | Scans and deploys off the UI thread |
| Legal | Respects the game EULA, single-player/offline only, credits and licences of dependencies | Uses official APIs, never rehosts files |

## What the best modding ecosystems do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| A stable modding API layer between game and mods | SMAPI (Stardew Valley), SKSE (Skyrim), Fabric API, R2API | Mods target the API; the API absorbs game updates |
| Data-only "content packs" | SMAPI Content Patcher, Factorio data stage, RimWorld XML defs | Most mods are data; let non-programmers make them |
| Built-in mod portal and dependency resolution | Factorio, Paradox games, Cities: Skylines (Workshop) | Official support beats third-party loaders |
| Update checks per mod | SMAPI (update keys), Thunderstore, Modrinth app | Users want to know what is outdated |
| Crash logs that name the mod | SMAPI log parser, MO2 | Support becomes self-service |
| Hot reload for mod developers | Some Unity modding setups (ScriptEngine for BepInEx), Godot editor | Fast iteration grows the creator community |
| Clear EULA statement on modding | Mojang usage guidelines, many indie games' modding policies | Clarity invites creators |

## Data-driven content packs (the safest, most popular mod type)
Many successful mods change data, not code. If you build a modding tool or your own moddable game, support JSON/YAML content packs that a loader validates and merges.

Not run — check before use.
```json
// mods/better-swords/manifest.json
{
  "id": "example.better-swords",
  "name": "Better Swords",
  "version": "1.2.0",
  "gameVersion": ">=1.4.0 <1.6.0",
  "dependencies": [],
  "contentPack": true
}
```
```json
// mods/better-swords/items.json  — overrides and additions keyed by stable IDs
{
  "override": { "sword_iron": { "damage": 14, "durability": 300 } },
  "add": { "sword_glass": { "name": "Glass Sword", "damage": 22, "durability": 40, "icon": "icons/glass.png" } }
}
```
Loader rules: validate against a JSON Schema, reject unknown fields with a message naming the file and line, apply mods in a deterministic order (load order list), log every override, and never let a content pack reference files outside its folder.

## Second worked example: making your own Godot 4 game moddable (indie game)
A different side of modding: an indie game that ships official mod support so players extend it safely. Godot can load extra **resource packs** (`.pck`/`.zip`) at runtime with `ProjectSettings.load_resource_pack`, which lets mods add or replace scenes, textures and data. Combine it with a manifest, a load-order list and a strict allow-list of what mods can touch.

Not run — check before use.
```gdscript
# mod_loader.gd — autoload singleton
extends Node

const MODS_DIR := "user://mods"
var loaded: Array[Dictionary] = []

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(MODS_DIR)
	var order := _read_load_order()
	for mod_file in order:
		_load_mod(MODS_DIR.path_join(mod_file))
	print("[mods] loaded %d mod(s)" % loaded.size())

func _read_load_order() -> PackedStringArray:
	var f := FileAccess.open(MODS_DIR.path_join("load_order.txt"), FileAccess.READ)
	if f == null:
		var all := DirAccess.get_files_at(MODS_DIR)
		return PackedStringArray(Array(all).filter(func(n): return n.ends_with(".zip") or n.ends_with(".pck")))
	return f.get_as_text().strip_edges().split("\n", false)

func _load_mod(path: String) -> void:
	if not FileAccess.file_exists(path):
		push_warning("[mods] missing %s" % path); return
	# replace_files=false: a mod cannot overwrite core files unless you choose to allow it
	if not ProjectSettings.load_resource_pack(path, false):
		push_warning("[mods] could not load %s" % path); return
	var manifest_path := "res://mods/%s/manifest.json" % path.get_file().get_basename()
	var manifest = JSON.parse_string(FileAccess.get_file_as_string(manifest_path))
	if typeof(manifest) != TYPE_DICTIONARY or not manifest.has("id"):
		push_warning("[mods] %s has no valid manifest" % path); return
	if not _game_version_ok(manifest.get("gameVersion", "")):
		push_warning("[mods] %s targets another game version; skipped" % manifest.id); return
	loaded.append(manifest)
	if manifest.has("entry_scene"):
		var scene := load("res://mods/%s/%s" % [manifest.id, manifest.entry_scene]) as PackedScene
		if scene: add_child(scene.instantiate())

func _game_version_ok(_range: String) -> bool:
	return true   # implement semver range checks against ProjectSettings "application/config/version"
```
Security reality: Godot resource packs can contain GDScript, which runs with the game's full permissions. For a game with online features or untrusted mod sources, restrict mods to **data and assets** (JSON, textures, audio) and expose a small scripting API through a sandboxed language you control (or none), and document that script mods are "run at your own risk". Distribute mods through Steam Workshop (`ISteamUGC`) or mod.io so players get updates and moderation ([[Template - Godot 4 Project]], [[Plugin and Extension Architectures]]).

## Harmony patch hygiene (for code mods)
Not run — check before use.
```csharp
[HarmonyPatch(typeof(PlayerHealth), nameof(PlayerHealth.TakeDamage))]
static class TakeDamagePatch
{
    // Prefix returning bool can skip the original: use sparingly, it breaks other mods patching the same method
    static void Prefix(ref float amount)
    {
        if (!Plugin.Enabled.Value) return;
        amount *= Plugin.DamageMultiplier.Value;          // config-driven, single-player only
    }

    // Catch and log instead of crashing the game
    static Exception? Finalizer(Exception? __exception)
    {
        if (__exception is not null) Plugin.Log.LogError($"TakeDamage patch failed: {__exception}");
        return null;                                        // swallow only if safe; otherwise return the exception
    }
}
```
Prefer postfixes and non-skipping prefixes; avoid transpilers unless you must (they break on every game update); target methods by name with `nameof` and check they exist at load, logging a clear "game updated, patch X disabled" message if not.

## Common AI mistakes on mods and modding tools
1. **Suggesting mods for online competitive games** or anything near anti-cheat.
2. **Mixing BepInEx 5 and 6 APIs** (`BaseUnityPlugin` vs `BasePlugin` for IL2CPP).
3. **Skipping prefixes** (`return false`) that silently break other mods.
4. **Per-frame allocations or reflection** in patches, costing FPS.
5. **Hard crashes on game updates** instead of version checks and graceful disable.
6. **Bundling the loader or other mods' DLLs** in a release instead of declaring dependencies.
7. **Rehosting mods** in a modpack zip.
8. **Saving mod-only data into the main save file**, so uninstalling corrupts saves.
9. **Running untrusted script mods with full permissions** in a game with online features, without warning players.
10. **Ignoring the game's EULA** and the mod site's API terms.

---

## Pitfalls
- **Shipping game DLLs** in your repo or zip → copyright problem. Reference them locally; use stub packages.
- **Wrong Unity version for asset bundles** → silent load failures. Match the game's Unity version exactly (check the game exe's file properties or `globalgamemanagers`).
- **Patching by string names** without checks → crashes after updates. Use `AccessTools.Method` and log a clear warning if it returns null, then skip that patch.
- **Mono mod on an IL2CPP build** (or the other way round) → nothing loads. Check for `GameAssembly.dll` first.
- **Antivirus flags** on loaders (`winhttp.dll` / `version.dll` proxy DLLs that BepInEx and others use). Tell users this is how the loader works; sign your own tools ([[Antivirus False Positives]]).
- **"Offline" mode that still has anti-cheat** → bans. Check the game's process list for anti-cheat services before writing a line.
- **Multiplayer desync**: a client-only gameplay change in co-op breaks sessions. Mark mods "everyone needs it" or "client-only, cosmetic".
- **Steam Workshop legal agreement** not accepted → item hidden. Show the flag and open the page.
- **API keys in source** (mod.io, Nexus, Thunderstore) → leaked. Env vars or user-supplied keys only.
- **Save-file coupling**: store mod data in a side file so removing the mod keeps saves loadable.
- **Transpilers** break on most game updates; prefer prefix/postfix.
- **Resource packs that overwrite core files** (Godot `replace_files=true`) can break the base game; default to additive.
- **Script mods are code execution**; treat mod sources as untrusted unless curated.

## Checklist
- [ ] Game allows mods (EULA/mod policy read); no anti-cheat in the modded mode
- [ ] Single-player/offline or all-players-install co-op only; nothing affects other players unfairly
- [ ] No game DLLs or assets in the repo or package
- [ ] Patches null-checked, logged, and skipped cleanly on mismatch
- [ ] Tested on a named game build; build number in README/changelog
- [ ] Package validates (manifest, icon 256×256, SemVer, dependencies)
- [ ] Uploads via official APIs; tokens in env vars
- [ ] Licence file present; third-party licences credited
- [ ] Game version check with graceful disable
- [ ] Mod data stored separately from main saves
- [ ] Manifest declares dependencies and supported game versions
- [ ] Your own moddable game: load order, manifest validation, additive packs by default, Workshop/mod.io distribution

## Quick reference
| Thing | Value |
|---|---|
| Mono vs IL2CPP | `Managed\Assembly-CSharp.dll` vs `GameAssembly.dll` |
| BepInEx plugin folder | `<Game>\BepInEx\plugins\` |
| BepInEx config | `<Game>\BepInEx\config\<guid>.cfg` |
| MelonLoader mods folder | `<Game>\Mods\` (from memory) |
| Fabric metadata | `fabric.mod.json` |
| NeoForge metadata | `META-INF/neoforge.mods.toml` (from memory) |
| Workshop create/submit | `ISteamUGC::CreateItem` → `StartItemUpdate` → `SubmitItemUpdate` |
| Thunderstore dependency | `Namespace-Name-1.2.3` |
| Nexus link scheme | `nxm://` |

## FAQ
**Is modding legal?**
Modding a game you own for personal single-player use is generally tolerated and often officially supported, but the EULA decides. Distributing the game's files, bypassing DRM or affecting other players is not allowed; when unsure, use only official mod tools.

**Can I sell a mod?**
Usually not safely: many EULAs and mod policies forbid paid mods, and Minecraft's usage guidelines restrict charging. Take donations (Ko-fi, Patreon early access only if allowed) or sell a modding tool instead.

**Why does antivirus flag BepInEx?**
It loads through a proxy DLL (`winhttp.dll` or similar) next to the game exe, which looks like DLL hijacking. That is expected; never ask users to disable AV wholesale, just explain and link the official release.

**BepInEx 5 or 6?**
BepInEx 5.4 for Mono Unity games (stable LTS). BepInEx 6 bleeding edge or MelonLoader for IL2CPP; 6 was still pre-release when checked on 2026-11-28.

**What does Steam Workshop cost?**
Nothing to upload; the game's developer enables Workshop for their app. Your tool needs the Steamworks SDK and a Steam user who owns the game.

**Do Nexus Mods or mod.io need an API key?**
Yes. mod.io issues keys per game and uses OAuth for user actions; Nexus asks apps to register and use SSO. Keep keys in env vars or user settings, never in the repo.

**How do I keep a mod working after game updates?**
Prefer postfix patches on public methods, null-check every target, log clearly, pin the tested build number, and run a checker like `patchcheck` after each update.

**Can I mod a game that has Easy Anti-Cheat in single-player?**
No. If the anti-cheat service runs, any injection risks a ban, even offline.
**How do I make my own game moddable?**
Start with data-driven content (JSON + assets) loaded from a mods folder with manifests and a load order; add scripting later through a narrow API. Ship through Steam Workshop or mod.io for discovery, updates and moderation.

**Are content-pack mods safer than code mods?**
Yes: they cannot run arbitrary code if your loader only reads data. They also survive game updates better.

**Should a mod use prefix or postfix patches?**
Postfix where possible, non-skipping prefix when you must change inputs, skipping prefix or transpiler only as a last resort.

---

## Unverified / changes fast
- BepInEx 6 is still pre-release/bleeding edge as far as could be checked on 2026-11-28 (5.4.23.x is the stable Mono line). Template package version and template names.
- MelonLoader API details for the current version; folder names.
- mod.io base URL (per-game hosts) and SDK names; Nexus Mods SSO, GraphQL API and download rules; Thunderstore CLI env var name.
- Facepunch.Steamworks method names; SteamCMD `workshop_build_item` VDF keys.
- Fabric Loader and Minecraft version numbers in the example; NeoForge metadata path.
- Licences of each loader; Minecraft Usage Guidelines on paid content.
- Godot `load_resource_pack` signature and pack path layout in 4.4+; Harmony `Finalizer` semantics.
- SMAPI/Content Patcher and Fabric API conventions mentioned in the benchmark.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Unity projects and moddable game code to learn from.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — mod managers and launcher-style tools.
- [[Platform Policies and Guidelines Directory]] — Steam, Minecraft and store rules.
- [[Postmortems - Supply Chain and Update Failures]] — why signed, reproducible mod packages matter.
- BepInEx docs: https://docs.bepinex.dev/
- Harmony docs: https://harmony.pardeike.net/
- Steamworks Workshop: https://partner.steamgames.com/doc/features/workshop
- mod.io docs: https://docs.mod.io/

## Sources
- https://github.com/BepInEx/BepInEx — stable builds are Unity Mono only; BepInEx 6 bleeding edge covers IL2CPP via Il2CppInterop (search result summary, checked 2026-11).
- https://newreleases.io/project/github/BepInEx/BepInEx/release/v5.4.9 — BepInEx 5 in LTS mode, 5.4 is the last line with major updates (checked 2026-11).
- https://docs.bepinex.dev/master/ — BepInEx 6 docs marked WIP (checked 2026-11).
- https://partner.steamgames.com/doc/features/workshop — Workshop overview (from memory, not fetched this session).
- https://docs.mod.io/ and https://fabricmc.net/develop/ and https://docs.neoforged.net/ — official docs to read before building (not fetched this session).
- https://docs.godotengine.org/en/stable/tutorials/export/exporting_pcks.html — runtime resource packs (from memory, not re-fetched 2026-12-01).
- https://harmony.pardeike.net/articles/patching.html — Harmony patch types (from memory).
- https://stardewvalleywiki.com/Modding:Index — SMAPI ecosystem as a reference modding API (from memory).

## Related
- [[Game-Adjacent Tools Build Guide]] · [[Steam Tools Build Guide]] · [[Anti-Cheat Compatibility Checklist]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Plugin and Extension Architectures]] · [[Unity 6 Crash Course]]
- [[Unreal Engine 5 Overview]] · [[Open Source, Closed Source and Licences]] · [[Antivirus False Positives]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Versioning, Changelogs and Release Notes]]
- [[App Types Playbook MOC]]
