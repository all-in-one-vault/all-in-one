---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, inventory, items, crafting, equipment, godot, unity, data-driven]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "Build item, inventory, equipment and crafting systems for standalone games: item definitions vs instances, slot/stack, weight and grid (Tetris) inventory models with a decision guide, a pure-logic inventory with add/remove/move/split/merge and change events in Godot 4.7 GDScript and Unity 6 C#, equipment with stat modifiers, recipes with stations and timed crafts, drag-and-drop UI, save format by stable IDs, unit tests, and a CLI that finds crafting-economy exploits."
use-when: ["adding an inventory, backpack, hotbar or equipment screen to a Godot or Unity game", "designing a crafting system for a survival, RPG or roguelite game", "choosing between slot, weight and grid inventories", "saving and loading items safely across game updates", "testing inventory and crafting logic without the UI"]
stack: [godot, unity, gdscript, csharp, python]
level: intermediate
verified: 2026-12-01
---

# Inventory, Items and Crafting Systems in Godot and Unity

> [!summary] TL;DR
> - Separate **item definitions** (read-only data: Godot `Resource`, Unity `ScriptableObject`, keyed by a stable string ID) from **item instances** (runtime: `{ def_id, count }` or a unique instance with durability/affixes). Saves store **IDs and numbers only**, never resource paths or object references.
> - Write the inventory as **pure logic with events** (no nodes, no UI): `add`, `remove`, `move`, `split`, `merge`, `count`, and a `changed(slot)` signal/event. UI listens and redraws. This makes it testable and reusable for chests, shops and NPCs.
> - Pick the model by genre: **slots + stacks** (most games), **weight/volume** (immersive sims, survival realism), **grid/Tetris** (looter shooters, RE-style), **unlimited list with filters** (RPGs with lots of loot), **hotbar-only** (arcade/roguelite).
> - Crafting = "check all inputs and output space → remove inputs → add outputs" as **one operation**, never interleaved with awaits/animations. Timed crafting stores an end timestamp.
> - Run an **economy checker** over recipes and shop prices in CI: no recipe loop may create value (buy A → craft B → sell B for more than A), and every item must be obtainable.

## Use this note when
- You are adding items to a Godot or Unity game: backpack, hotbar, chests, equipment, crafting bench, shops.
- You need to choose an inventory model and want code that won't need rewriting when the UI changes.
- Items vanish or duplicate after save/load or after splitting stacks.
- Read instead: [[Inventory, Tools and Hotbars in Roblox]] for Roblox (server authority, Tools); [[Game Menus Inventory Shop and Onboarding]] for inventory screen design; [[Save Systems and Settings Menus]] for the save layer; [[Procedural Generation Recipes]] for loot tables.

## Concepts

| Term | Meaning | Where it lives |
|---|---|---|
| Item definition (def) | Name, icon, max stack, category, base stats, flags | `.tres` / `ScriptableObject`, loaded into a registry by ID |
| Item ID | Stable string, never reused or renamed (`"wood"`, `"sword_iron"`) | In defs, saves, recipes, loot tables |
| Stack | `{ id, count }` for interchangeable items | Inventory slot |
| Unique instance | `{ id, uid, durability, level, affixes }` | Inventory slot (count = 1) |
| Slot | A position in a container; empty or one stack/instance | Inventory |
| Container | An inventory: player bag, chest, shop, equipment | Logic object |
| Recipe | Inputs → outputs (+ station, time, unlock) | Resource/SO with ID |
| Modifier | A stat change from equipment or consumables (`+5 attack`, `×1.1 speed`) | Def or instance affix |

### Inventory model decision guide

| Model | How it limits | Feels like | Good for | Cost |
|---|---|---|---|---|
| Slots + stacks | N slots; stack size per item | Minecraft, Stardew Valley, Terraria | Most games | Low |
| Hotbar only | 3–10 slots | Arcade, roguelite runs, jam games | Short sessions | Very low |
| Weight / volume | Total weight; over-limit slows | Skyrim, survival sims | Realism, logistics decisions | Medium (UI for weights, encumbrance rules) |
| Grid (Tetris) | 2D grid, items have shapes | Resident Evil 4, Escape from Tarkov, Diablo-likes | Tactical packing as gameplay | High (fit search, rotation, drag UI) |
| Unlimited list | No limit; sort/filter | Many RPGs, gacha collections | Loot-heavy games | Medium (filters, compare, junk management) |
| Category pages | Separate tabs per type, each slots | Pokémon, Zelda | Large item variety with clear types | Low–medium |

If unsure, **slots + stacks with 20–40 slots** is the safest default.

## Data model

### Godot 4.7: definitions and registry

All Godot code: Not run — check before use. Typed GDScript.

```gdscript
# item_def.gd
class_name ItemDef
extends Resource

enum Category { MATERIAL, CONSUMABLE, WEAPON, ARMOR, TOOL, KEY }

@export var id: StringName              # stable, never renamed
@export var display_name_key: String    # translation key, e.g. "item.wood.name"
@export var icon: Texture2D
@export var category: Category
@export_range(1, 9999) var max_stack := 99
@export var unique := false             # true = instances with their own state (durability, affixes)
@export var value := 1                  # base sell price
@export var weight := 0.0
@export var equip_slot: StringName = &"" # &"weapon", &"head"... empty = not equippable
@export var modifiers: Dictionary = {}  # {"attack": 5, "speed_mult": 1.1}
@export var max_durability := 0
```

```gdscript
# item_db.gd (autoload "ItemDB")
extends Node

var _defs: Dictionary = {} # StringName -> ItemDef

func _ready() -> void:
	_load_dir("res://items")

func _load_dir(path: String) -> void:
	for f in DirAccess.get_files_at(path):
		var file := f.trim_suffix(".remap") # exported builds rename resources
		if file.ends_with(".tres"):
			var def := load(path.path_join(file)) as ItemDef
			if def == null or def.id == &"":
				push_error("Bad item def: " + file)
				continue
			assert(not _defs.has(def.id), "Duplicate item id " + def.id)
			_defs[def.id] = def

func get_def(id: StringName) -> ItemDef:
	return _defs.get(id)

func has(id: StringName) -> bool:
	return _defs.has(id)
```

The `.remap` trim matters: in exported Godot builds, `.tres` files can appear as `.tres.remap` in directory listings.

### Godot: the inventory (pure logic)

```gdscript
# inventory.gd
class_name Inventory
extends RefCounted

signal slot_changed(index: int)
signal changed

# A slot is null or a Dictionary: {"id": StringName, "count": int, "uid": String?, "durability": int?}
var slots: Array = []

func _init(size: int) -> void:
	slots.resize(size) # filled with null

func count(id: StringName) -> int:
	var n := 0
	for s in slots:
		if s != null and s.id == id:
			n += s.count
	return n

func space_for(id: StringName) -> int:
	var def := ItemDB.get_def(id)
	if def == null:
		return 0
	var space := 0
	for s in slots:
		if s == null:
			space += 1 if def.unique else def.max_stack
		elif not def.unique and s.id == id:
			space += def.max_stack - s.count
	return space

# Adds up to `amount`; returns how many did NOT fit (0 = all added).
func add(id: StringName, amount: int) -> int:
	var def := ItemDB.get_def(id)
	if def == null or amount <= 0:
		return amount
	var left := amount
	if not def.unique:
		# 1) Top up existing stacks.
		for i in slots.size():
			var s = slots[i]
			if left > 0 and s != null and s.id == id and s.count < def.max_stack:
				var put := mini(left, def.max_stack - s.count)
				s.count += put
				left -= put
				slot_changed.emit(i)
	# 2) Fill empty slots.
	for i in slots.size():
		if left <= 0:
			break
		if slots[i] == null:
			if def.unique:
				slots[i] = {"id": id, "count": 1, "uid": _uid(), "durability": def.max_durability}
				left -= 1
			else:
				var put := mini(left, def.max_stack)
				slots[i] = {"id": id, "count": put}
				left -= put
			slot_changed.emit(i)
	if left != amount:
		changed.emit()
	return left

# All-or-nothing removal. Returns false and changes nothing if not enough.
func remove(id: StringName, amount: int) -> bool:
	if amount <= 0 or count(id) < amount:
		return false
	var left := amount
	for i in range(slots.size() - 1, -1, -1): # take from the back so the hotbar empties last
		var s = slots[i]
		if left > 0 and s != null and s.id == id:
			var take := mini(left, s.count)
			s.count -= take
			left -= take
			if s.count == 0:
				slots[i] = null
			slot_changed.emit(i)
	changed.emit()
	return true

# Move/merge/swap between slots (possibly in another container).
func move_to(from: int, target: Inventory, to: int, amount := -1) -> void:
	var a = slots[from]
	if a == null or (target == self and from == to):
		return
	var b = target.slots[to]
	var n: int = a.count if amount < 0 else clampi(amount, 1, a.count)
	var def := ItemDB.get_def(a.id)
	if b == null:
		if n == a.count:
			target.slots[to] = a
			slots[from] = null
		else:
			target.slots[to] = {"id": a.id, "count": n}
			a.count -= n
	elif b.id == a.id and not def.unique:
		var put := mini(n, def.max_stack - b.count)
		b.count += put
		a.count -= put
		if a.count == 0:
			slots[from] = null
	elif n == a.count:
		# Swap whole slots.
		target.slots[to] = a
		slots[from] = b
	else:
		return # partial move onto a different item: not allowed
	slot_changed.emit(from)
	target.slot_changed.emit(to)
	changed.emit()
	if target != self:
		target.changed.emit()

func split(index: int) -> void:
	var s = slots[index]
	if s == null or s.count < 2:
		return
	var empty := slots.find(null)
	if empty == -1:
		return
	move_to(index, self, empty, s.count / 2)

func to_save() -> Array:
	return slots.map(func(s): return null if s == null else s.duplicate())

func load_save(data: Array) -> void:
	slots.fill(null)
	for i in mini(data.size(), slots.size()):
		var s = data[i]
		if typeof(s) == TYPE_DICTIONARY and ItemDB.has(StringName(s.get("id", ""))):
			var def := ItemDB.get_def(StringName(s.id))
			s.id = StringName(s.id)
			s.count = clampi(int(s.get("count", 1)), 1, def.max_stack)
			slots[i] = s
		# Unknown IDs (removed items) are dropped; log them for support.
	changed.emit()

static func _uid() -> String:
	return "%x%x" % [Time.get_ticks_usec(), randi()]
```

Why it's shaped like this:
- `add` returns the **remainder**, so callers decide what to do with overflow (drop on the ground, send to mail, refuse the pickup).
- `remove` is all-or-nothing, so crafting and shops can't half-pay.
- No `await` anywhere: every operation completes in one call.
- Signals let several UIs (bag, hotbar, crafting panel) stay in sync without polling.

### Equipment and stat modifiers

```gdscript
# equipment.gd
class_name Equipment
extends RefCounted

signal equipment_changed

const SLOTS := [&"weapon", &"head", &"body", &"ring"]
var equipped: Dictionary = {} # slot -> item dictionary (same shape as inventory slots)

func equip(bag: Inventory, bag_index: int) -> bool:
	var item = bag.slots[bag_index]
	if item == null:
		return false
	var def := ItemDB.get_def(item.id)
	if def.equip_slot == &"" or not def.equip_slot in SLOTS:
		return false
	var previous = equipped.get(def.equip_slot)
	equipped[def.equip_slot] = item
	bag.slots[bag_index] = previous # swap old gear into the bag slot (may be null)
	bag.slot_changed.emit(bag_index)
	bag.changed.emit()
	equipment_changed.emit()
	return true

# Additive first, then multiplicative: base + sum(adds), then * product(mults).
func stat(name: String, base: float) -> float:
	var add := 0.0
	var mult := 1.0
	for item in equipped.values():
		var mods: Dictionary = ItemDB.get_def(item.id).modifiers
		add += float(mods.get(name, 0.0))
		mult *= float(mods.get(name + "_mult", 1.0))
	return (base + add) * mult
```

Write down the stacking order (additive then multiplicative, or percentages summed) once and use it everywhere; inconsistent stacking is the most common balance bug ([[Game Maths Essentials]] balance maths).

### Crafting

```gdscript
# recipe.gd
class_name Recipe
extends Resource

@export var id: StringName
@export var inputs: Dictionary = {}   # StringName -> int
@export var outputs: Dictionary = {}  # StringName -> int
@export var station: StringName = &"" # &"" = craft anywhere; &"workbench", &"furnace"
@export var seconds := 0.0            # 0 = instant
@export var unlocked_by: StringName = &"" # flag in the save; &"" = always known
```

```gdscript
# crafter.gd
class_name Crafter
extends RefCounted

enum Result { OK, UNKNOWN, LOCKED, WRONG_STATION, MISSING_INPUTS, NO_SPACE }

static func can_craft(r: Recipe, bag: Inventory, station: StringName, flags: Dictionary, times := 1) -> Result:
	if r == null:
		return Result.UNKNOWN
	if r.unlocked_by != &"" and not flags.get(r.unlocked_by, false):
		return Result.LOCKED
	if r.station != &"" and r.station != station:
		return Result.WRONG_STATION
	for id in r.inputs:
		if bag.count(id) < r.inputs[id] * times:
			return Result.MISSING_INPUTS
	# Conservative space check: assume inputs don't free slots.
	for id in r.outputs:
		if bag.space_for(id) < r.outputs[id] * times:
			return Result.NO_SPACE
	return Result.OK

static func craft(r: Recipe, bag: Inventory, station: StringName, flags: Dictionary, times := 1) -> Result:
	var check := can_craft(r, bag, station, flags, times)
	if check != Result.OK:
		return check
	for id in r.inputs:
		var ok := bag.remove(id, r.inputs[id] * times)
		assert(ok)
	for id in r.outputs:
		var left := bag.add(id, r.outputs[id] * times)
		assert(left == 0)
	return Result.OK
```

Timed crafting (furnace, 30 s): remove inputs at start and store `{ "recipe": id, "times": n, "done_at": Time.get_unix_time_from_system() + seconds * n }` in the station's save data. When the player opens the station after `done_at`, outputs move to its output slot. Storing an end time survives saving, loading and closing the game (decide whether real time or play time counts; real time is simpler but invites clock changes — clamp negative durations).

### Drag and drop UI (Godot Control)

```gdscript
# slot_view.gd — one per visible slot; a GridContainer holds them.
extends PanelContainer

@export var index := 0
var inventory: Inventory

@onready var _icon: TextureRect = %Icon
@onready var _count: Label = %Count

func bind(inv: Inventory, i: int) -> void:
	inventory = inv
	index = i
	inv.slot_changed.connect(func(changed_index: int): if changed_index == index: _refresh())
	_refresh()

func _refresh() -> void:
	var s = inventory.slots[index]
	_icon.texture = ItemDB.get_def(s.id).icon if s != null else null
	_count.text = str(s.count) if s != null and s.count > 1 else ""
	tooltip_text = tr(ItemDB.get_def(s.id).display_name_key) if s != null else ""

func _get_drag_data(_at: Vector2) -> Variant:
	if inventory.slots[index] == null:
		return null
	var preview := TextureRect.new()
	preview.texture = _icon.texture
	preview.size = Vector2(48, 48)
	set_drag_preview(preview)
	# Shift-drag moves half the stack.
	var half := Input.is_key_pressed(KEY_SHIFT)
	return {"inv": inventory, "index": index, "half": half}

func _can_drop_data(_at: Vector2, data: Variant) -> bool:
	return typeof(data) == TYPE_DICTIONARY and data.has("inv")

func _drop_data(_at: Vector2, data: Variant) -> void:
	var src: Inventory = data.inv
	var amount := -1
	if data.half:
		amount = maxi(1, src.slots[data.index].count / 2)
	src.move_to(data.index, inventory, index, amount)
```

Add gamepad support: focusable slots (`focus_mode = FOCUS_ALL`), "A" picks up/places, "X" splits, "Y" quick-moves to the other container. Drag-only inventories fail on controllers and Steam Deck ([[Game UI Implementation in Engines]]).

## Unity 6 implementation

All C#: Not run — check before use. Unity 6.3 LTS.

```csharp
// ItemDef.cs
using System.Collections.Generic;
using UnityEngine;

public enum ItemCategory { Material, Consumable, Weapon, Armor, Tool, Key }

[CreateAssetMenu(menuName = "Items/Item")]
public sealed class ItemDef : ScriptableObject
{
    public string id;                 // stable, never renamed
    public string nameKey;            // localisation key
    public Sprite icon;
    public ItemCategory category;
    [Min(1)] public int maxStack = 99;
    public bool unique;
    public int value = 1;
    public string equipSlot = "";
    public List<StatMod> modifiers = new();
}

[System.Serializable]
public struct StatMod { public string stat; public float add; public float mult; }
```

```csharp
// ItemDb.cs — loads every ItemDef; use Addressables labels or a single list asset in production.
using System.Collections.Generic;
using UnityEngine;

public static class ItemDb
{
    static Dictionary<string, ItemDef> _defs;

    public static void Init(IEnumerable<ItemDef> defs)
    {
        _defs = new Dictionary<string, ItemDef>();
        foreach (var d in defs)
        {
            if (string.IsNullOrEmpty(d.id) || !_defs.TryAdd(d.id, d))
                Debug.LogError($"Bad or duplicate item id on {d.name}");
        }
    }

    public static ItemDef Get(string id) => _defs != null && _defs.TryGetValue(id, out var d) ? d : null;
}
```

```csharp
// Inventory.cs — plain C#, no MonoBehaviour, so it is easy to test.
using System;
using System.Collections.Generic;

[Serializable]
public sealed class ItemStack
{
    public string id;
    public int count;
    public string uid;       // unique items only
    public int durability;
    public ItemStack Clone() => (ItemStack)MemberwiseClone();
}

public sealed class Inventory
{
    public readonly ItemStack[] Slots;
    public event Action<int> SlotChanged;
    public event Action Changed;

    public Inventory(int size) => Slots = new ItemStack[size];

    public int Count(string id)
    {
        int n = 0;
        foreach (var s in Slots) if (s != null && s.id == id) n += s.count;
        return n;
    }

    public int SpaceFor(string id)
    {
        var def = ItemDb.Get(id);
        if (def == null) return 0;
        int space = 0;
        foreach (var s in Slots)
        {
            if (s == null) space += def.unique ? 1 : def.maxStack;
            else if (!def.unique && s.id == id) space += def.maxStack - s.count;
        }
        return space;
    }

    /// <returns>Amount that did not fit.</returns>
    public int Add(string id, int amount)
    {
        var def = ItemDb.Get(id);
        if (def == null || amount <= 0) return amount;
        int left = amount;
        if (!def.unique)
            for (int i = 0; i < Slots.Length && left > 0; i++)
            {
                var s = Slots[i];
                if (s == null || s.id != id || s.count >= def.maxStack) continue;
                int put = Math.Min(left, def.maxStack - s.count);
                s.count += put; left -= put; SlotChanged?.Invoke(i);
            }
        for (int i = 0; i < Slots.Length && left > 0; i++)
        {
            if (Slots[i] != null) continue;
            int put = def.unique ? 1 : Math.Min(left, def.maxStack);
            Slots[i] = new ItemStack { id = id, count = put, uid = def.unique ? Guid.NewGuid().ToString("N") : null };
            left -= put; SlotChanged?.Invoke(i);
        }
        if (left != amount) Changed?.Invoke();
        return left;
    }

    public bool Remove(string id, int amount)
    {
        if (amount <= 0 || Count(id) < amount) return false;
        int left = amount;
        for (int i = Slots.Length - 1; i >= 0 && left > 0; i--)
        {
            var s = Slots[i];
            if (s == null || s.id != id) continue;
            int take = Math.Min(left, s.count);
            s.count -= take; left -= take;
            if (s.count == 0) Slots[i] = null;
            SlotChanged?.Invoke(i);
        }
        Changed?.Invoke();
        return true;
    }

    public List<ItemStack> ToSave()
    {
        var list = new List<ItemStack>(Slots.Length);
        foreach (var s in Slots) list.Add(s?.Clone());
        return list;
    }

    public void LoadSave(IReadOnlyList<ItemStack> data, Action<string> onUnknown = null)
    {
        Array.Clear(Slots, 0, Slots.Length);
        for (int i = 0; i < Math.Min(data.Count, Slots.Length); i++)
        {
            var s = data[i];
            if (s == null) continue;
            var def = ItemDb.Get(s.id);
            if (def == null) { onUnknown?.Invoke(s.id); continue; }
            s.count = Math.Clamp(s.count, 1, def.maxStack);
            Slots[i] = s;
        }
        Changed?.Invoke();
    }
}
```

```csharp
// InventoryTests.cs — Unity Test Framework (Edit Mode). Not run — check before use.
using NUnit.Framework;
using UnityEngine;

public class InventoryTests
{
    [SetUp]
    public void Setup()
    {
        var wood = ScriptableObject.CreateInstance<ItemDef>(); wood.id = "wood"; wood.maxStack = 50;
        var sword = ScriptableObject.CreateInstance<ItemDef>(); sword.id = "sword"; sword.maxStack = 1; sword.unique = true;
        ItemDb.Init(new[] { wood, sword });
    }

    [Test]
    public void Add_FillsStacksThenEmptySlots_AndReturnsOverflow()
    {
        var inv = new Inventory(2);
        Assert.AreEqual(0, inv.Add("wood", 70));
        Assert.AreEqual(50, inv.Slots[0].count);
        Assert.AreEqual(20, inv.Slots[1].count);
        Assert.AreEqual(40, inv.Add("wood", 70)); // only 30 space left
    }

    [Test]
    public void Remove_IsAllOrNothing()
    {
        var inv = new Inventory(3);
        inv.Add("wood", 10);
        Assert.IsFalse(inv.Remove("wood", 11));
        Assert.AreEqual(10, inv.Count("wood"));
    }

    [Test]
    public void UniqueItems_GetOwnSlotsAndIds()
    {
        var inv = new Inventory(3);
        Assert.AreEqual(0, inv.Add("sword", 2));
        Assert.AreNotEqual(inv.Slots[0].uid, inv.Slots[1].uid);
    }

    [Test]
    public void LoadSave_DropsUnknownIds()
    {
        var inv = new Inventory(2);
        string dropped = null;
        inv.LoadSave(new[] { new ItemStack { id = "removed_item", count = 3 } }, id => dropped = id);
        Assert.AreEqual("removed_item", dropped);
        Assert.IsNull(inv.Slots[0]);
    }
}
```

UI in Unity: bind each slot view to `SlotChanged`; for drag and drop with uGUI implement `IBeginDragHandler`, `IDragHandler`, `IEndDragHandler`, `IDropHandler`; with UI Toolkit use pointer events and a manipulator. Keep the same gamepad rules as Godot (select, split, quick-move). See [[Unity 6 Crash Course]] and [[Game UI Implementation in Engines]].

## Saving

| Rule | Why |
|---|---|
| Save `{id, count, uid, durability}` only | Resource paths and object references break when files move |
| Keep IDs forever | Renaming an ID orphans saved items; add a migration table `{"old_id": "new_id"}` if you must |
| Clamp on load | A save edited by hand (or a bug) can't create a 1,000,000 stack |
| Drop unknown IDs with a log, or convert to a placeholder item | Removed items shouldn't crash the load |
| Version the save | Inventory size or slot layout changes need migrations ([[Save Systems and Settings Menus]]) |
| Use invariant formats | JSON numbers, not locale-formatted strings |

## Multiplayer note

In online games, the server or host owns inventories; clients send intents (`move slot 3 → 7`, `craft recipe X`) and receive slot updates. The same pure-logic `Inventory` class runs on the server; the client mirrors it. See [[Multiplayer Netcode]] and [[Game Backends beyond Roblox]] (server-validated economies), and [[Inventory, Tools and Hotbars in Roblox]] for a full intent-based example.

## What great looks like

| Area | Quality bar |
|---|---|
| Architecture | Inventory logic has zero engine-node/UI dependencies; chests, shops and the player bag reuse it |
| Correctness | Unit tests cover add overflow, all-or-nothing remove, split/merge/swap, unique items, save round-trip and unknown IDs |
| Crafting | Craft is one synchronous operation; UI shows missing inputs and "no space" before the player clicks |
| Data | Defs and recipes are assets with stable IDs; a validation step fails the build on duplicates or recipes referencing missing items |
| UX | Mouse, gamepad and touch all work; quick-move, split, sort, compare tooltips; full-bag warning |
| Economy | The economy checker reports no value-creating loops and no unobtainable items |

## Worked example: Orb Rush meta-progression with shards and a forge

Orb Rush ([[Build a Small Game Start to Finish in Godot]]) is run-based. Adding a light between-run economy:

1. **Items.** Materials: `shard_blue`, `shard_red`, `shard_gold` (stack 999) dropped by enemies during runs and kept after death. Relics (unique): `relic_magnet`, `relic_dash`, `relic_shield` with modifiers (`magnet_radius: +40`, `dash_cooldown_mult: 0.85`, `shield_hits: +1`).
2. **Containers.** `Inventory.new(24)` for the stash; `Equipment` with two `relic` slots (change `SLOTS` to `[&"relic_1", &"relic_2"]` and set `equip_slot` dynamically when equipping).
3. **Recipes.** `relic_magnet` = 30 blue + 10 red at `&"forge"`; upgrades are recipes consuming the relic + shards and producing a `_plus` version (unique items carry `level` instead if you prefer fewer defs).
4. **Run start.** The player's equipped relics apply modifiers through `Equipment.stat("magnet_radius", base)`; the pick-1-of-3 upgrades from the walkthrough stack on top using the same additive-then-multiplicative order.
5. **Save.** `stash.to_save()`, equipment dictionary and unlocked recipe flags go into the v2 JSON save from [[Save Systems and Settings Menus]].
6. **Balance.** Average shards per run measured with the opt-in telemetry from [[Game Testing and QA]]; first relic targeted at run 3–4, all three by run ~15 ([[Core Loops, Progression and Rewards]]).
7. **Tests.** GUT tests mirror the Unity tests above, plus "crafting with exactly enough inputs leaves zero" and "crafting with a full stash returns NO_SPACE and changes nothing".

## Second worked example: a CLI that finds crafting-economy exploits (Python)

Survival, MMO-lite and idle games often ship a recipe loop that prints money: buy A for 10, craft 2 B, sell each B for 8. This command-line checker reads recipes and prices (exported from your assets as JSON) and reports profitable loops, unobtainable items and items with no use.

Not run — check before use. Python 3.12+, standard library only.

```python
#!/usr/bin/env python3
"""econcheck.py - find value-creating loops and dead items in a crafting economy.

items.json:   {"wood": {"buy": 2, "sell": 1, "source": ["gather"]}, "plank": {"sell": 1}, ...}
recipes.json: [{"id": "plank", "in": {"wood": 1}, "out": {"plank": 2}}, ...]
"""
import json
import sys
from collections import defaultdict

def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def cheapest_costs(items, recipes, rounds=50):
    # Cost to obtain one unit: min(buy price, cheapest recipe). Bellman-Ford style relaxation.
    INF = float("inf")
    cost = {i: items[i].get("buy", INF) for i in items}
    for i, d in items.items():
        if "gather" in d.get("source", []):
            cost[i] = min(cost[i], d.get("gather_cost", 0))
    for _ in range(rounds):
        changed = False
        for r in recipes:
            in_cost = sum(cost.get(i, INF) * n for i, n in r["in"].items())
            out_units = sum(r["out"].values())
            if in_cost == INF or out_units == 0:
                continue
            for o, n in r["out"].items():
                per_unit = in_cost / out_units  # split input cost evenly across outputs
                if per_unit < cost.get(o, INF) - 1e-9:
                    cost[o] = per_unit
                    changed = True
        if not changed:
            return cost, False
    return cost, True  # still changing after many rounds: a cost-reducing cycle exists

def main(items_path, recipes_path):
    items, recipes = load(items_path), load(recipes_path)
    problems = []
    for r in recipes:
        for i in list(r["in"]) + list(r["out"]):
            if i not in items:
                problems.append(f"recipe {r['id']}: unknown item {i}")
    cost, cycling = cheapest_costs(items, recipes)
    if cycling:
        problems.append("cost-reducing crafting cycle detected (items can be multiplied)")
    for i, d in items.items():
        if cost.get(i, float("inf")) == float("inf"):
            problems.append(f"{i}: unobtainable (no buy price, gather source or recipe)")
        sell = d.get("sell")
        if sell is not None and cost.get(i, float("inf")) < sell:
            problems.append(f"{i}: obtain for {cost[i]:.2f}, sells for {sell} -> money loop")
    used = defaultdict(int)
    for r in recipes:
        for i in r["in"]:
            used[i] += 1
    for i, d in items.items():
        if used[i] == 0 and d.get("sell") is None and d.get("category") == "material":
            problems.append(f"{i}: material with no recipe use and no sell price (dead item)")
    for p in problems:
        print(p)
    print(f"{len(problems)} problem(s), {len(items)} items, {len(recipes)} recipes")
    return 1 if problems else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
```

Run it in CI after an export step (a small Godot `@tool` script or Unity editor menu that writes `items.json`/`recipes.json` from the assets). It is a heuristic (it splits input cost evenly across multiple outputs), but it catches the classic "sell price above crafting cost" and "recipe cycle multiplies items" bugs before players do.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Storing `ItemDef` references or resource paths in saves | Breaks when assets move; can load arbitrary resources | Save IDs; resolve through the registry |
| Inventory logic inside the UI script | Can't test; chests/shops duplicate logic | Pure logic class + views listening to events |
| `await` animation between removing inputs and adding outputs | Quitting or a second click mid-animation loses or duplicates items | Mutate first, animate after |
| Stack split that copies the dictionary but keeps the same count | Duplicates items | Subtract from the source in the same function |
| Unique items as stacks with count > 1 | Durability/affixes shared across copies | Unique = one per slot with its own uid |
| Drag-and-drop only | Unusable on gamepad and Steam Deck | Focus-based selection with buttons |
| Sorting by display name | Breaks across languages; unstable order | Sort by category, rarity, then ID or localised name with locale-aware compare |
| Unclamped loads | Edited saves create infinite items | Clamp counts to `max_stack` on load |

## FAQ

**Q: Resource/ScriptableObject or JSON for item definitions?**
Engine assets give editor previews, icons and type safety; JSON suits modding and spreadsheets. A common pattern: assets in the project, export to JSON for tools and mods ([[Modding Support and Steam Workshop in Your Own Game]]).

**Q: How many slots?**
20–40 for slot inventories in action/survival games; a full bag should be a decision point, not constant friction. Offer storage chests and bag upgrades as progression.

**Q: Should crafting take time?**
In survival/base-building, yes (queues create planning); in action games, instant crafting with a short animation feels better. Never block the player in a menu for long crafts — use queues.

**Q: How do I handle "craft max"?**
Compute the max `times` from inputs and output space (`min(count(input)/needed)` and `space_for(output)/produced`) and pass it as `times`; still one operation.

**Q: Weight and slots together?**
Possible (slots for structure, weight for movement penalty). Show both clearly; most players understand one limit better than two.

**Q: Where do loot tables go?**
Separate data that outputs item IDs and counts, then calls `add` ([[Procedural Generation Recipes]] has weighted loot tables and pity timers).

## Pitfalls
- **Signals firing during load** before UI is ready: emit one `changed` after load, and have views refresh fully on bind.
- **Equipment swaps with a full bag.** Swapping into the bag slot you came from avoids "nowhere to put the old item".
- **Stack size changes in updates.** Lowering `max_stack` makes old saves over the limit; clamp and put the overflow into a mail/overflow container rather than deleting it.
- **Floating-point weights.** Sum weights as integers (grams) to avoid drift in limit checks.
- **Tooltips computing stats every frame.** Cache computed stats and refresh on `equipment_changed`.

## Unverified / changes fast
- Godot `.remap` behaviour in export listings and `DirAccess.get_files_at` — Godot 4 behaviour as remembered; check 4.7 docs.
- Unity Test Framework attribute usage is long-standing; check package versions in [[Game Testing and QA]].
- Economy-checker heuristics are a starting point, not proof of a balanced economy.

## Real-world references
- Inventory and crafting designs to study: Minecraft (slots + recipes), Stardew Valley (slots, chests, crafting by unlock), Resident Evil 4 (grid), Valheim (weight + stations) — design notes in [[Game Menus Inventory Shop and Onboarding]] and [[Game Menus Shops and Inventory References]].
- Open-source inventory implementations: [[Reference Repos - Godot, Unity and Indie Games]] (check licences).
- Economy and progression design: [[Core Loops, Progression and Rewards]] and [[Retention Mechanics That Work]].

## Sources
- Godot docs, `Resource`, `Control._get_drag_data` / `_can_drop_data` / `_drop_data`: https://docs.godotengine.org/en/stable/classes/class_control.html (from knowledge, not fetched 2026-12-01)
- Unity docs, `ScriptableObject`, EventSystems drag interfaces, Unity Test Framework: https://docs.unity3d.com (from knowledge)
- No fast-changing facts (prices, policies, versions) are relied on beyond engine versions listed in [[Game Engines & Gamedev MOC]].

## Related
- [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]]
- [[Inventory, Tools and Hotbars in Roblox]] · [[Game Menus Inventory Shop and Onboarding]] · [[Save Systems and Settings Menus]]
- [[Game Programming Patterns]] · [[Procedural Generation Recipes]] · [[Game Maths Essentials]]
- [[Game UI Implementation in Engines]] · [[Game Testing and QA]] · [[Multiplayer Netcode]]
- [[Modding Support and Steam Workshop in Your Own Game]] · [[Game Localisation Pipeline in Godot, Unity and Unreal]]
- [[Game Engines & Gamedev MOC]]
