---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, modding, steam-workshop, ugc, godot, unity, unreal, plugins]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "How to make your own game moddable: the five levels of mod support (data, assets, content packs, sandboxed scripts, native code), a mod manifest with load order, dependencies and API versions, data-merging rules, loading packs in Godot (load_resource_pack), Unity (Addressables catalogs, IL2CPP limits) and Unreal (pak mounting), Lua sandboxing, Steam Workshop setup and the full ISteamUGC upload and install flow (Steamworks.NET and GodotSteam), mod.io as the cross-platform option, safe mode, multiplayer rules and legal terms."
use-when: ["planning mod support for a Godot, Unity or Unreal game", "adding Steam Workshop uploads and downloads to a game", "choosing between data mods, content packs, Lua scripts and code mods", "designing a mod manifest, load order and conflict rules", "keeping mods from crashing the game or harming players"]
stack: [godot, unity, unreal, csharp, gdscript, steamworks, lua]
level: advanced
verified: 2026-12-01
---

# Modding Support and Steam Workshop in Your Own Game

> [!summary] TL;DR
> - Pick the **lowest mod level that delivers the fun**: (1) data files (JSON/CSV for items, enemies, levels) → (2) asset replacement → (3) content packs (Godot `.pck`, Unity Addressables catalogs, Unreal `.pak`) → (4) **sandboxed scripts** (Lua via MoonSharp in C#) → (5) native code mods (C# assemblies, GDScript in packs). Each level up multiplies support cost and security risk.
> - Make the **base game load its own content the same way mods do** (a "core" mod with a manifest). If your own content uses the mod path, mod support stays working; bolted-on mod support rots.
> - Every mod needs a **manifest**: `id`, `version`, `gameApiVersion`, `dependencies`, `loadAfter`. Load order = topological sort; later mods override earlier ones by stable **IDs**, never by file position.
> - **Code mods are not sandboxed.** A Godot `.pck` with scripts or a C# DLL can do anything the game can (read files, open sockets). Say so in the mod browser, never auto-download code mods in multiplayer, and prefer Lua with a whitelisted API for scripting.
> - Steam Workshop (checked 2026-12-01 on Steamworks docs): enable **ISteamUGC** in Workshop Configuration, set a **Steam Cloud quota** (preview images use it), publish; `CreateItem` → check `m_bUserNeedsToAcceptWorkshopLegalAgreement` → `StartItemUpdate` → `SetItemContent`/`SetItemPreview` → `SubmitItemUpdate`; on launch enumerate `GetSubscribedItems` and read `GetItemInstallInfo`; listen for `ItemInstalled_t`. Workshop is hidden until you set its visibility. For consoles and non-Steam stores, look at **mod.io**.

## Use this note when
- You want players to make levels, items, skins or new rules for your game.
- You are adding Steam Workshop (or mod.io) uploads and subscriptions.
- You need a manifest, load order and conflict rules that won't break with every update.
- Read instead: [[Game Mods and Modding Tools Build Guide]] for writing mods for *other people's* games (BepInEx, MelonLoader, Harmony, UE4SS) and for mod tools; [[Steam Tools Build Guide]] for apps that browse Steam/Workshop from outside a game.

## The five levels of mod support

| Level | What modders change | Engine route | Risk | Support cost | Good for |
|---|---|---|---|---|---|
| 1. Data | Numbers, items, enemies, waves, dialogue, levels (JSON/CSV/your level format) | Your own loader reads a folder | Very low (validate input) | Low | Roguelites, tower defense, card games, RPG stats |
| 2. Assets | Textures, sounds, models, music, fonts | Load raw files at runtime (`Image.load_from_file`, `UnityWebRequestTexture`, etc.) | Low (malformed files can crash decoders) | Low–medium | Skins, texture packs, voice packs |
| 3. Content packs | Whole scenes, prefabs, materials, levels made in your editor | Godot `.pck`, Unity Addressables/AssetBundles, Unreal `.pak` + plugin | Medium; **high in Godot if packs contain scripts** | Medium (version lock to your engine version) | Level packs, new units, cosmetics |
| 4. Sandboxed scripts | New behaviours through your API | Lua (MoonSharp/NLua in C#, a Lua GDExtension in Godot), Wasm runtimes | Medium (sandbox bugs, infinite loops) | High (you maintain an API) | New abilities, game modes, AI |
| 5. Native code | Anything | C# assemblies (Mono only), GDScript/C# in packs, Unreal C++ plugins | **Full machine access** | Very high | Single-player sandboxes with a strong community |

Decision rules:
- **Start at level 1** even if you plan more. Data-driven content is also how you build the game ([[Game Programming Patterns]] data-driven design; [[Godot 4 Crash Course]] custom `Resource`s).
- **Level 3 locks mods to your engine version.** Godot packs and Unity bundles built with one engine version may not load in another. Document "mods must be rebuilt after major engine updates".
- **Unity IL2CPP builds cannot load new C# assemblies.** For code mods in Unity, ship Mono builds (desktop) or use Lua/data. Console and mobile builds are IL2CPP.
- **Multiplayer**: only levels 1–3 should sync automatically, and only after hash checks; never run downloaded code from a server you joined.

## Architecture: the game is the first mod

```text
game/
  mods/
    core/                 <- your own content, shipped
      mod.json
      data/enemies.json
      data/items.json
      packs/core.pck      (optional)
  user://mods/            <- local mods (writable folder)
  <Workshop install dirs> <- Steam-managed folders, read-only to you
```

Load sequence:
1. **Discover** manifests in `core`, the user mods folder and every subscribed Workshop item.
2. **Read settings**: which mods are enabled (saved list), and whether "safe mode" is on.
3. **Resolve**: check `gameApiVersion`, dependencies and cycles; sort (topological, ties by user order).
4. **Load data** in order into registries keyed by ID (later overrides earlier, or patches).
5. **Load packs/assets** in order.
6. **Run scripts** (if supported) with the sandboxed API.
7. **Validate** the final registries (every referenced ID exists, numbers in range). Disable mods that fail, with a readable error.
8. **Fingerprint** the active mod set (hash of `id@version` list) for saves and multiplayer.

### Manifest

Not run — check before use (format only).

```json
{
  "id": "acme.frost-enemies",
  "name": "Frost Enemies",
  "version": "1.3.0",
  "gameApiVersion": 2,
  "authors": ["Acme"],
  "description": "Adds three ice enemies and a frozen arena.",
  "dependencies": [{ "id": "core", "minVersion": "1.0.0" }],
  "loadAfter": ["community.balance-tweaks"],
  "incompatibleWith": ["other.no-enemies"],
  "contains": { "data": true, "assets": true, "pack": false, "scripts": false },
  "multiplayer": "client-and-server"
}
```

- `id` is reverse-domain style and **never changes**. Saves reference it.
- `gameApiVersion` is an integer you bump when you break the data format or script API; reject mods with a different major API, warn on minor.
- `contains.scripts` drives the "this mod runs code" warning.

### Merging rules (data mods)

| Operation | Example | Rule |
|---|---|---|
| Add | New enemy `frost_bat` | New ID → added |
| Replace | Same ID `slime` with full definition | Later mod wins |
| Patch | `{"$patch": "slime", "hp": 30}` | Only listed fields change |
| Remove | `{"$remove": "slime"}` | Removed unless another mod depends on it (then error) |
| Append to list | `{"$patch": "wave_3", "$append": {"spawns": ["frost_bat"]}}` | Explicit, so mods don't overwrite each other's additions |

Patches are what let ten mods coexist. Without them, two balance mods that each replace `slime` fully will silently cancel each other.

## Code

All code: Not run — check before use.

### Godot 4: mod loader with data registries and packs (GDScript, Godot 4.7)

```gdscript
# mod_loader.gd (autoload "ModLoader")
extends Node

const GAME_API_VERSION := 2
const USER_MODS := "user://mods"

var registries := {"enemies": {}, "items": {}, "arenas": {}}
var active_mods: Array[Dictionary] = []
var errors: PackedStringArray = []
var safe_mode := false

func load_all(extra_dirs: PackedStringArray = []) -> void:
	var found: Array[Dictionary] = []
	found.append_array(_scan("res://mods"))
	found.append_array(_scan(USER_MODS))
	for dir in extra_dirs: # Workshop install folders
		var m := _read_manifest(dir)
		if not m.is_empty():
			found.append(m)
	var enabled := _enabled_ids()
	var candidates := found.filter(func(m): return m.id == "core" or (not safe_mode and enabled.has(m.id)))
	active_mods = _sort(candidates)
	for mod in active_mods:
		_load_data(mod)
		if mod.get("contains", {}).get("pack", false):
			var pck: String = mod._dir.path_join("content.pck")
			# replace_files = false: a mod pack cannot silently overwrite core files.
			if not ProjectSettings.load_resource_pack(pck, false):
				errors.append("%s: could not load pack" % mod.id)
	_validate()

func _scan(root: String) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	var dir := DirAccess.open(root)
	if dir == null:
		return out
	for sub in dir.get_directories():
		var m := _read_manifest(root.path_join(sub))
		if not m.is_empty():
			out.append(m)
	return out

func _read_manifest(dir_path: String) -> Dictionary:
	var path := dir_path.path_join("mod.json")
	if not FileAccess.file_exists(path):
		return {}
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("id") or not parsed.has("version"):
		errors.append("%s: bad mod.json" % dir_path)
		return {}
	if int(parsed.get("gameApiVersion", -1)) != GAME_API_VERSION:
		errors.append("%s: needs game API %s" % [parsed.id, parsed.get("gameApiVersion")])
		return {}
	parsed["_dir"] = dir_path
	return parsed

func _sort(mods: Array) -> Array[Dictionary]:
	# Kahn's algorithm on dependencies + loadAfter. Unknown loadAfter targets are ignored.
	var by_id := {}
	for m in mods:
		by_id[m.id] = m
	var incoming := {}
	var edges := {}
	for m in mods:
		incoming[m.id] = 0
		edges[m.id] = []
	for m in mods:
		var after: Array = m.get("loadAfter", [])
		for d in m.get("dependencies", []):
			if not by_id.has(d.id):
				errors.append("%s: missing dependency %s" % [m.id, d.id])
			after.append(d.id)
		for a in after:
			if by_id.has(a):
				edges[a].append(m.id)
				incoming[m.id] += 1
	var queue: Array = mods.filter(func(m): return incoming[m.id] == 0).map(func(m): return m.id)
	var out: Array[Dictionary] = []
	while not queue.is_empty():
		var id = queue.pop_front()
		out.append(by_id[id])
		for nxt in edges[id]:
			incoming[nxt] -= 1
			if incoming[nxt] == 0:
				queue.append(nxt)
	if out.size() != mods.size():
		errors.append("Mod dependency cycle detected; cyclic mods were skipped.")
	return out

func _load_data(mod: Dictionary) -> void:
	for kind in registries.keys():
		var path: String = mod._dir.path_join("data/%s.json" % kind)
		if not FileAccess.file_exists(path):
			continue
		var entries = JSON.parse_string(FileAccess.get_file_as_string(path))
		if typeof(entries) != TYPE_ARRAY:
			errors.append("%s: %s.json must be an array" % [mod.id, kind])
			continue
		for e in entries:
			if typeof(e) != TYPE_DICTIONARY:
				continue
			if e.has("$remove"):
				registries[kind].erase(e["$remove"])
			elif e.has("$patch"):
				var target: Dictionary = registries[kind].get(e["$patch"], {})
				if target.is_empty():
					errors.append("%s: patch target %s not found" % [mod.id, e["$patch"]])
					continue
				for k in e.keys():
					if not str(k).begins_with("$"):
						target[k] = e[k]
			elif e.has("id"):
				e["_source"] = mod.id
				registries[kind][e.id] = e

func _validate() -> void:
	for id in registries.enemies.keys():
		var e: Dictionary = registries.enemies[id]
		var hp := float(e.get("hp", 0))
		if hp <= 0.0 or hp > 100000.0:
			errors.append("enemy %s (%s): hp out of range" % [id, e.get("_source", "?")])
			registries.enemies.erase(id)

func _enabled_ids() -> PackedStringArray:
	var cfg := ConfigFile.new()
	if cfg.load("user://mods.cfg") != OK:
		return []
	return cfg.get_value("mods", "enabled", PackedStringArray())

func fingerprint() -> String:
	var parts := active_mods.map(func(m): return "%s@%s" % [m.id, m.version])
	return ",".join(parts).sha256_text()
```

Godot facts to respect:
- `ProjectSettings.load_resource_pack(path, replace_files := true, offset := 0)` mounts a `.pck`/`.zip` into `res://`. Passing `replace_files = false` stops a pack overwriting files already loaded (a mod can still add new paths).
- Scripts inside a pack run with full engine access; GDScript has no sandbox. A level pack made of scenes that reference **only your scripts** is much safer: scan the pack's file list and reject `.gd`, `.cs`, `.gdextension` files if you don't want code mods. (Packing tools for modders: give them a "mod template" Godot project with your scripts as stubs and a one-click export preset.)
- Export modders' packs with **the same Godot version** as the game.

### Unity: Addressables content catalogs (C#)

```csharp
// ModContentLoader.cs — Unity 6, Addressables. Not run — check before use.
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.AddressableAssets;
using UnityEngine.AddressableAssets.ResourceLocators;
using UnityEngine.ResourceManagement.AsyncOperations;

public sealed class ModContentLoader
{
    readonly List<IResourceLocator> _locators = new();

    // Each mod folder contains a catalog built by your Mod SDK project (catalog_*.json + bundles).
    public async Task<bool> LoadCatalogAsync(string modDir)
    {
        string catalog = null;
        foreach (var f in Directory.GetFiles(modDir, "catalog*.json")) { catalog = f; break; }
        if (catalog == null) return false;

        AsyncOperationHandle<IResourceLocator> handle = Addressables.LoadContentCatalogAsync(catalog, autoReleaseHandle: false);
        await handle.Task;
        if (handle.Status != AsyncOperationStatus.Succeeded) return false;
        _locators.Add(handle.Result);
        return true;
    }

    // Mods register content under labels such as "mod-enemy"; the game loads by label.
    public async Task<IList<GameObject>> LoadByLabelAsync(string label)
    {
        var handle = Addressables.LoadAssetsAsync<GameObject>(label, null);
        await handle.Task;
        return handle.Status == AsyncOperationStatus.Succeeded ? handle.Result : new List<GameObject>();
    }
}
```

The "Mod SDK" is a Unity project you publish with the same Unity version, your shared scripts (as a package or DLL), and an Addressables group template. Mod bundles can only reference scripts that exist in the game build, which is a useful safety property: bundles carry no new code. Shader variants and render pipeline settings must match the game build or materials turn pink.

### Lua scripting sandbox in C# (MoonSharp)

```csharp
// LuaMods.cs — MoonSharp 2.x. Not run — check before use.
using System;
using MoonSharp.Interpreter;

public sealed class LuaMods
{
    // Only safe modules: no io, os, load, dofile, require of files.
    const CoreModules SafeModules = CoreModules.Preset_HardSandbox | CoreModules.Coroutine | CoreModules.Metatables;

    public Script CreateSandbox(string modId, IGameApi api)
    {
        var script = new Script(SafeModules);
        script.Options.DebugPrint = s => api.Log(modId, s);
        // Expose a narrow, validated API. Never expose engine objects directly.
        script.Globals["game"] = new Table(script)
        {
            ["spawnEnemy"] = (Action<string, double, double>)((id, x, y) => api.SpawnEnemy(modId, id, x, y)),
            ["onWaveStart"] = (Action<Closure>)(fn => api.RegisterWaveHook(modId, fn)),
            ["random"] = (Func<double>)(() => api.ModRandom(modId)), // seeded per mod for replays
        };
        return script;
    }

    public void RunFile(Script script, string code, TimeSpan budget)
    {
        // MoonSharp has no built-in instruction limit: run hooks as coroutines and
        // stop them after N resumes, or run on a worker thread you can abandon.
        var fn = script.LoadString(code);
        var co = script.CreateCoroutine(fn);
        var started = DateTime.UtcNow;
        co.Coroutine.AutoYieldCounter = 10_000; // yield every 10k instructions
        while (co.Coroutine.State != CoroutineState.Dead)
        {
            co.Coroutine.Resume();
            if (DateTime.UtcNow - started > budget)
                throw new ScriptRuntimeException("mod script exceeded its time budget");
        }
    }
}

public interface IGameApi
{
    void Log(string modId, string message);
    void SpawnEnemy(string modId, string enemyId, double x, double y); // validates enemyId exists and caps counts
    void RegisterWaveHook(string modId, Closure fn);
    double ModRandom(string modId);
}
```

MoonSharp's `Preset_HardSandbox` excludes file and OS access; `AutoYieldCounter` turns long-running code into resumable chunks so you can enforce a time budget. MoonSharp's maintenance status is **unverified** for 2026; NLua (native Lua 5.4) is faster but needs native libraries per platform and its own sandboxing (remove `io`, `os`, `debug`, `load*`, `package`).

### Steam Workshop: upload and install (Steamworks.NET)

```csharp
// WorkshopService.cs — Steamworks.NET (2026.165.x targets Steamworks SDK 1.65). Not run — check before use.
using System;
using System.Collections.Generic;
using Steamworks;

public sealed class WorkshopService
{
    readonly AppId_t _appId;
    CallResult<CreateItemResult_t> _createResult;
    CallResult<SubmitItemUpdateResult_t> _submitResult;
    Callback<ItemInstalled_t> _installed;

    public event Action<PublishedFileId_t, string> ItemReady; // id, folder

    public WorkshopService(AppId_t appId)
    {
        _appId = appId;
        _createResult = CallResult<CreateItemResult_t>.Create();
        _submitResult = CallResult<SubmitItemUpdateResult_t>.Create();
        _installed = Callback<ItemInstalled_t>.Create(OnInstalled);
    }

    // ---- Upload ----------------------------------------------------------
    public void Publish(string title, string description, string contentFolder, string previewPng,
                        PublishedFileId_t existing, Action<bool, string> done)
    {
        void Upload(PublishedFileId_t id)
        {
            UGCUpdateHandle_t h = SteamUGC.StartItemUpdate(_appId, id);
            SteamUGC.SetItemTitle(h, title);
            SteamUGC.SetItemDescription(h, description);
            SteamUGC.SetItemContent(h, contentFolder);     // a folder, uploaded as the item
            SteamUGC.SetItemPreview(h, previewPng);        // stored with Steam Cloud quota
            SteamUGC.SetItemTags(h, new List<string> { "Arena" });
            SteamUGC.SetItemMetadata(h, "{\"gameApiVersion\":2}");
            SteamUGC.SetItemVisibility(h, ERemoteStoragePublishedFileVisibility.k_ERemoteStoragePublishedFileVisibilityPublic);
            var call = SteamUGC.SubmitItemUpdate(h, "Uploaded from in-game editor");
            _submitResult.Set(call, (r, ioFail) =>
            {
                if (ioFail || r.m_eResult != EResult.k_EResultOK) { done(false, $"Upload failed: {r.m_eResult}"); return; }
                if (r.m_bUserNeedsToAcceptWorkshopLegalAgreement) OpenLegal(id);
                done(true, id.ToString());
            });
        }

        if (existing != PublishedFileId_t.Invalid) { Upload(existing); return; }

        var create = SteamUGC.CreateItem(_appId, EWorkshopFileType.k_EWorkshopFileTypeCommunity);
        _createResult.Set(create, (r, ioFail) =>
        {
            if (ioFail || r.m_eResult != EResult.k_EResultOK) { done(false, $"Create failed: {r.m_eResult}"); return; }
            if (r.m_bUserNeedsToAcceptWorkshopLegalAgreement) OpenLegal(r.m_nPublishedFileId);
            Upload(r.m_nPublishedFileId); // store this id with the local project so updates reuse it
        });
    }

    static void OpenLegal(PublishedFileId_t id) =>
        SteamFriends.ActivateGameOverlayToWebPage($"steam://url/CommunityFilePage/{id}");

    // ---- Install / enumerate ---------------------------------------------
    public List<(PublishedFileId_t id, string folder)> InstalledSubscriptions()
    {
        var result = new List<(PublishedFileId_t, string)>();
        uint count = SteamUGC.GetNumSubscribedItems();
        var ids = new PublishedFileId_t[count];
        SteamUGC.GetSubscribedItems(ids, count);
        foreach (var id in ids)
        {
            var state = (EItemState)SteamUGC.GetItemState(id);
            if ((state & EItemState.k_EItemStateInstalled) == 0)
            {
                SteamUGC.DownloadItem(id, false); // ItemInstalled_t fires when done
                continue;
            }
            if (SteamUGC.GetItemInstallInfo(id, out ulong _, out string folder, 1024, out uint _))
                result.Add((id, folder));
        }
        return result;
    }

    void OnInstalled(ItemInstalled_t e)
    {
        if (e.m_unAppID != _appId) return; // fires for other apps too
        if (SteamUGC.GetItemInstallInfo(e.m_nPublishedFileId, out ulong _, out string folder, 1024, out uint _))
            ItemReady?.Invoke(e.m_nPublishedFileId, folder);
    }
}
```

Remember `SteamAPI.RunCallbacks()` must run every frame (Steamworks.NET's `SteamManager` does this) or no callbacks fire. Treat Workshop folders as **read-only**; copy files you need to modify into your own folder.

### Steam Workshop in Godot (GodotSteam)

```gdscript
# workshop.gd — GodotSteam (GDExtension). Signal/method names follow GodotSteam's
# docs as remembered; check them against your GodotSteam version. Not run — check before use.
extends Node

const APP_ID := 480 # replace with your app id; 480 is Valve's Spacewar test app

func _ready() -> void:
	Steam.item_created.connect(_on_item_created)
	Steam.item_updated.connect(_on_item_updated)
	Steam.item_installed.connect(_on_item_installed)

var _pending := {}

func publish(title: String, folder: String, preview: String) -> void:
	_pending = {"title": title, "folder": ProjectSettings.globalize_path(folder), "preview": ProjectSettings.globalize_path(preview)}
	Steam.createItem(APP_ID, Steam.WORKSHOP_FILE_TYPE_COMMUNITY)

func _on_item_created(result: int, file_id: int, accept_tos: bool) -> void:
	if result != Steam.RESULT_OK:
		push_error("createItem failed: %s" % result)
		return
	if accept_tos:
		Steam.activateGameOverlayToWebPage("steam://url/CommunityFilePage/%s" % file_id)
	var handle := Steam.startItemUpdate(APP_ID, file_id)
	Steam.setItemTitle(handle, _pending.title)
	Steam.setItemContent(handle, _pending.folder)
	Steam.setItemPreview(handle, _pending.preview)
	Steam.submitItemUpdate(handle, "First upload")

func _on_item_updated(result: int, accept_tos: bool) -> void:
	print("Workshop update result: ", result)

func installed_mod_dirs() -> PackedStringArray:
	var dirs := PackedStringArray()
	for file_id in Steam.getSubscribedItems():
		var info: Dictionary = Steam.getItemInstallInfo(file_id)
		if info.get("ret", false):
			dirs.append(info["folder"])
	return dirs

func _on_item_installed(app_id: int, file_id: int) -> void:
	if app_id == APP_ID:
		print("Installed workshop item ", file_id, " - offer a reload")
```

Pass `installed_mod_dirs()` to `ModLoader.load_all(...)`. GodotSteam builds must match your Godot version; the Asset Library listed GodotSteam GDExtension builds based on Steamworks SDK 1.59–1.62 in 2026 (search result, **unverified** which is current).

### Workshop setup steps (Steamworks partner site)

From Valve's implementation guide (checked 2026-12-01):
1. **Steam Cloud**: set a per-user byte quota and file count (preview images are stored there). Publish.
2. **Workshop Configuration**: tick "Enable ISteamUGC for file transfer". Save and publish.
3. **Visibility**: Workshop content is hidden by default. Set the Visibility State under Workshop > General; "Everyone" needs the Workshop checklist complete (branding, title, description and at least one public item).
4. Use **your game's App ID** in `CreateItem` (not a separate tool's ID).
5. Queries return up to **50 results per page** (`unPage` starts at 1); release query handles with `ReleaseQueryUGCRequest`.
6. `DeleteItem` is immediate and cannot be undone: confirm in your UI.

## mod.io vs Steam Workshop vs your own

| Need | Steam Workshop | mod.io | Your own server |
|---|---|---|---|
| PC on Steam only | Best: free, built into Steam, auto-updates | Works | Rarely worth it |
| Epic/GOG/itch and consoles | No | Designed for cross-platform including consoles (**check current platform terms**) | Possible; moderation is on you |
| Moderation, reports, takedowns | Valve's tools + your moderators | mod.io dashboard + your rules | All yours |
| Cost | Free | Check current pricing/revenue terms (**unverified** 2026) | Hosting + staff |
| Paid mods | Not generally (curated items only) | Has a monetisation programme (**unverified** details) | Payments, tax, refunds yourself |

Console platforms have strict rules for user-generated content (moderation, reporting, age ratings). Read [[Console Porting Deep Dive]] before promising console mods.

## Safety, stability and UX

| Feature | Why | How |
|---|---|---|
| Safe mode | A broken mod must not lock players out | If the previous launch crashed before the main menu, start with only `core` and offer to disable mods |
| Crash attribution | Players blame the game | Log mod load order and the last mod hook called into crash reports ([[Game Testing and QA]]) |
| Code warning | Informed consent | "This mod runs code on your PC" badge for `contains.scripts`/native |
| Per-save mod list | Saves with missing mods break | Store the fingerprint + mod list in the save header; warn on mismatch ([[Save Systems and Settings Menus]]) |
| Achievements | Easy cheating | Disable achievements/leaderboards when gameplay-changing mods are active, and say so |
| Multiplayer | Desyncs and remote code | Host sends its fingerprint; clients must match exactly; auto-download only data/asset mods |
| Load-order UI | Power users need control | Drag to reorder, show dependency errors inline, one-click "sort automatically" |
| Updates | Workshop auto-updates mid-session | On `ItemInstalled_t`, offer "Reload mods" at the main menu only |

## Legal and policy items

| Item | US / UK / EU note |
|---|---|
| Mod licence in your EULA | State who owns mods (usually the modder), your licence to host/distribute them, and that mods must not include others' copyrighted content |
| Takedowns | US: DMCA notice-and-takedown; EU: Digital Services Act notice-and-action duties for hosting services; UK: Online Safety Act duties for user-to-user services. Steam/mod.io handle much of this on their platforms; your own hosting puts it on you |
| Workshop legal agreement | Steam requires users to accept it before items become visible; show the link near the submit button (Valve guide) |
| Age ratings | User content can affect ratings statements (e.g. "Users Interact", "content not rated") — check IARC/ESRB/PEGI wording for your stores |
| Privacy | Workshop uploads show the Steam profile; your own mod hosting collects personal data (GDPR/UK GDPR) |

This is general information, not legal advice.

## What great looks like

| Area | Quality bar |
|---|---|
| Architecture | Base content loads through the same mod pipeline (core mod); removing all mods yields a working game |
| Robustness | A mod with bad JSON, missing deps, a cycle or out-of-range numbers is disabled with a clear message; the game still starts |
| Safety | Code mods flagged; Lua sandbox with no file/OS access and a time budget; no remote code in multiplayer |
| Compatibility | `gameApiVersion` checked; patch operations let several mods edit the same entity |
| Workshop | Upload from inside the game or a mod tool with progress, legal-agreement handling and update-in-place; subscribed items appear without restarting (at the main menu) |
| Support | Mod list and fingerprint in crash reports and save headers; safe mode after a crash |

## Worked example: Orb Rush arena and enemy mods

[[Build a Small Game Start to Finish in Godot]] built Orb Rush with enemy types as custom `Resource`s ([[Godot 4 Crash Course]]). Adding mods:

1. **Move core content to `res://mods/core/`**: `data/enemies.json` (`chaser`, `dasher`, `splitter`), `data/arenas.json`, plus `mod.json` with `gameApiVersion = 2`. The enemy factory now reads `ModLoader.registries.enemies` and builds the existing `EnemyStats` resource from the dictionary.
2. **Data mods**: a modder adds `frost_bat` with `"behaviour": "dasher"` (behaviours are a fixed list of your scripts — modders choose, they don't write code). Validation checks `behaviour` is one of `chaser|dasher|splitter|orbiter`.
3. **Arena mods**: arenas are tile layouts in JSON using the same format as [[Tilemaps and Level Design Workflow]]'s Arena Pack, validated with its flood-fill check (every orb reachable).
4. **Skins**: `assets/` PNGs loaded with `Image.load_from_file` → `ImageTexture.create_from_image`, size-capped at 1024×1024.
5. **Workshop**: an in-game "Arena Editor → Publish" button calls `workshop.gd`; the content folder is the mod directory (manifest + data + preview).
6. **Leaderboards**: Daily Run leaderboards only accept runs with the core-only fingerprint; modded runs go to a separate "modded" board.
7. **Tests**: a GUT test loads a fixture mod folder with a patch, a removal and a cycle, and asserts the registry and error list ([[Game Testing and QA]]).

## Second worked example: a plugin system for a .NET desktop tool

The same ideas (manifest, API version, isolation, opt-in code) apply to a desktop app with plugins, e.g. an image-batch tool where plugins add new filters.

Not run — check before use. .NET 10.

```csharp
// PluginHost.cs
using System.Reflection;
using System.Runtime.Loader;
using System.Text.Json;

public interface IFilterPlugin            // lives in a small shared "Contracts" assembly
{
    string Id { get; }
    string Name { get; }
    byte[] Apply(byte[] rgba, int width, int height);
}

public sealed record PluginManifest(string Id, string Version, int HostApiVersion, string Assembly);

sealed class PluginLoadContext(string mainAssemblyPath) : AssemblyLoadContext(isCollectible: true)
{
    readonly AssemblyDependencyResolver _resolver = new(mainAssemblyPath);
    protected override Assembly? Load(AssemblyName name)
    {
        // Share the contracts assembly with the host so interface types match.
        if (name.Name == typeof(IFilterPlugin).Assembly.GetName().Name) return null;
        var path = _resolver.ResolveAssemblyToPath(name);
        return path is null ? null : LoadFromAssemblyPath(path);
    }
}

public sealed class PluginHost
{
    public const int HostApiVersion = 1;
    public List<(IFilterPlugin plugin, PluginLoadContext ctx)> Loaded { get; } = new();

    public void LoadAll(string pluginsDir, ISet<string> userApproved)
    {
        foreach (var dir in Directory.GetDirectories(pluginsDir))
        {
            var manifestPath = Path.Combine(dir, "plugin.json");
            if (!File.Exists(manifestPath)) continue;
            var m = JsonSerializer.Deserialize<PluginManifest>(File.ReadAllText(manifestPath));
            if (m is null || m.HostApiVersion != HostApiVersion) continue;
            if (!userApproved.Contains(m.Id)) continue; // code runs with the user's rights: ask first
            var asmPath = Path.GetFullPath(Path.Combine(dir, m.Assembly));
            if (!asmPath.StartsWith(Path.GetFullPath(dir))) continue; // no path escape
            var ctx = new PluginLoadContext(asmPath);
            var asm = ctx.LoadFromAssemblyPath(asmPath);
            foreach (var t in asm.GetTypes().Where(t => typeof(IFilterPlugin).IsAssignableFrom(t) && !t.IsAbstract))
                if (Activator.CreateInstance(t) is IFilterPlugin p) Loaded.Add((p, ctx));
        }
    }
}
```

`AssemblyLoadContext` gives version isolation and unloading (`isCollectible: true`), **not** security: plugin code runs with the app's full rights. That's the same trust model as Godot packs with scripts or Unity Mono DLL mods. For untrusted plugins, run them out of process (a helper process with restricted rights) or use a Wasm runtime. See [[Desktop App Engineering MOC]] for packaging context.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Loading mod DLLs in a Unity IL2CPP build | IL2CPP can't load new managed assemblies | Mono build for code mods, or Lua/data mods |
| Calling a Godot pack "sandboxed" | Scripts in packs have full access | Reject script files in packs or warn clearly |
| Overriding content by file path | Two mods replacing the same file silently conflict | Stable IDs + patch operations |
| No API version in the manifest | Every game update breaks mods with confusing errors | `gameApiVersion` with clear rejection messages |
| Forgetting `SteamAPI.RunCallbacks` | CreateItem/Submit never complete | Run callbacks every frame |
| Writing into Workshop install folders | Steam overwrites or verifies them | Copy to your own folder |
| Ignoring `m_bUserNeedsToAcceptWorkshopLegalAgreement` | Items stay hidden; users think upload failed | Open the item page in the overlay and explain |
| Auto-downloading server mods in multiplayer | Remote code execution risk | Only data/asset mods with hash checks |
| No safe mode | One bad mod = game won't start | Crash-on-launch detection → core-only start |

## FAQ

**Q: Do I need mod support at launch?**
Usually no. Ship with data-driven content internally (level 1 shape), then open it after launch when the community asks. Retro-fitting a data format is far harder than opening one you already use.

**Q: Can I let mods add new scripts in Godot without full trust?**
Not with GDScript. Options: a Lua or Wasm GDExtension with your API, or a "behaviour library" (modders compose your scripts through data). Most successful Godot mod scenes accept full-trust mods and rely on community trust and Workshop reports.

**Q: How do I build an in-game level editor that uploads to Workshop?**
Save levels in your data format into a project folder with `mod.json` and a preview screenshot (`get_viewport().get_texture().get_image().save_png(...)`), then call the publish flow. Store the returned `PublishedFileId` in the project so the next publish updates the same item.

**Q: How do I handle mods in save files?**
Save stable IDs and the mod list. On load, missing items become placeholders ("Unknown item from mod X") rather than crashes; offer to remove them.

**Q: What about achievements with mods?**
Many games disable achievements when gameplay mods are active and keep them for cosmetic-only mods. Mark mods `"affectsGameplay": false` in the manifest to support that.

**Q: Unreal?**
Unreal supports mods through plugins/`pak` files built with a matching editor (often distributed as a "mod kit" editor build) and through mod.io's Unreal plugin. It is heavier than Godot/Unity because modders need the engine and your project's shared content; budget accordingly ([[Unreal Engine 5 Overview]]).

## Pitfalls
- **Engine upgrades break packs/bundles.** Announce engine upgrades to modders and keep the mod SDK in sync.
- **Unbounded mod content.** Cap texture sizes, entity counts and file sizes at load; a 16K texture mod will crash low-end machines.
- **Path traversal.** Mod files referencing `../../` must be rejected; resolve and check every path stays inside the mod folder.
- **Localisation.** Mods need string tables too; let them add keys to your translation system ([[Game Localisation Pipeline in Godot, Unity and Unreal]]).
- **Performance blame.** Show per-mod load time and script time in a debug overlay.
- **Workshop item IDs as mod IDs.** Use the manifest `id`; the same mod may also exist locally or on mod.io.

## Unverified / changes fast
- GodotSteam signal and method names above are from memory of its docs; check your installed version.
- MoonSharp 2026 maintenance status and AutoYieldCounter behaviour — **unverified**.
- mod.io pricing, platform coverage and monetisation terms — **unverified** 2026-12-01; read mod.io's current docs.
- Steamworks.NET 2026.165.3 (NuGet, Oct 2026) targets Steamworks SDK 1.65 — from search results 2026-12-01; the GitHub releases page looked stale.
- Legal summaries (DSA, Online Safety Act) are general — check current guidance for your size and region.

## Real-world references
- Games with strong mod scenes built on data-first design: Factorio (Lua API), RimWorld (XML defs + C# with Harmony), Stardew Valley (SMAPI, community-built), Minecraft (community loaders) — see [[Architecture Case Studies - Games and Roblox]] (Factorio) and [[Game Mods and Modding Tools Build Guide]].
- Open-source games with mod support to study: [[Reference Repos - Godot, Unity and Indie Games]] (check licences).
- Workshop store-page and community practices: [[Publishing Indie Games]] and [[Marketing an Indie Game]].

## Sources
- Steamworks, Workshop implementation guide: https://partner.steamgames.com/doc/features/workshop/implementation — setup steps, upload flow, legal-agreement flag, subscriptions, `ItemInstalled_t`, 50 results per query page, `DeleteItem` irreversible (checked 2026-12-01)
- Steamworks.NET on NuGet: https://www.nuget.org/packages/Steamworks.NET.AnyCPU/ — 2026.165.3, SDK 1.65 (search result 2026-12-01)
- GodotSteam asset listings: https://godotengine.org/asset-library/asset/2445 (search result 2026-12-01)
- Godot `ProjectSettings.load_resource_pack`: https://docs.godotengine.org/en/stable/classes/class_projectsettings.html (from knowledge)
- Unity Addressables `LoadContentCatalogAsync`: https://docs.unity3d.com/Packages/com.unity.addressables@latest (from knowledge)
- MoonSharp: https://www.moonsharp.org (from knowledge)
- .NET `AssemblyLoadContext`: https://learn.microsoft.com/dotnet/core/dependency-loading/understanding-assemblyloadcontext (from knowledge)

## Related
- [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]
- [[Game Mods and Modding Tools Build Guide]] · [[Steam Tools Build Guide]] · [[Game Backends beyond Roblox]]
- [[Game Programming Patterns]] · [[Save Systems and Settings Menus]] · [[Publishing Indie Games]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]]
- [[Game Localisation Pipeline in Godot, Unity and Unreal]] · [[Inventory, Items and Crafting Systems in Godot and Unity]]
- [[Game Engines & Gamedev MOC]]
