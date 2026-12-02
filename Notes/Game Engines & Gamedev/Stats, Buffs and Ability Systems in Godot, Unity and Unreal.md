---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, stats, modifiers, buffs, status-effects, abilities, cooldowns, gas, godot, unity, unreal, data-driven]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "Build data-driven stats, modifiers, buffs/debuffs, status effects and abilities for RPGs, action games and roguelites: the base + flat + additive % + multiplicative % + override formula with a fixed order, cached stat sheets with dirty flags, stacking rules (refresh, stack, independent, strongest), tick effects, tags for stun/immunity, a damage pipeline, ability definitions with costs, cooldowns, cast times and targeting, implemented in Godot 4.7 GDScript and Unity 6 C#, with a map to Unreal's Gameplay Ability System and a Discord bot example using timestamp-based buffs."
use-when: ["adding stats, buffs, debuffs or status effects to a game", "building an ability system with cooldowns, costs and cast times", "designing upgrade or item modifiers for a roguelite or RPG", "deciding whether to use Unreal's Gameplay Ability System", "fixing stacking bugs where buffs multiply out of control or never expire"]
stack: [godot, unity, unreal, gdscript, csharp, cpp, typescript]
level: intermediate
verified: 2026-12-01
---

# Stats, Buffs and Ability Systems in Godot, Unity and Unreal

> [!summary] TL;DR
> - A **stat** = base value + modifiers, computed in a fixed order: **override → (base + flat) × (1 + Σ additive %) × Π(1 + multiplicative %)**, then clamp. Write this order down once; every designer and tooltip uses it.
> - Modifiers carry a **source** (item, buff, upgrade) so you can remove everything from one source in one call. Cache final values and recompute only when a modifier changes (**dirty flag**), not every frame.
> - **Effects** (buffs, debuffs, DoTs, stuns) are data: duration, tick interval, modifiers, tags granted, and a **stacking rule** (refresh duration, add stack up to N, independent instances, keep strongest). Most "buff gets stronger forever" bugs are a missing stacking rule.
> - **Tags** (`stunned`, `silenced`, `immune.fire`, `burning`) answer questions like "can I cast?" without checking specific effects. Abilities declare `blocked_by` and `requires` tags.
> - **Abilities** are data + a small runner: cost, cooldown, cast time, targeting, and a list of effect applications. Cooldowns and casts use **game time**; persistent or offline timers use **timestamps**.
> - Unreal: use the **Gameplay Ability System (GAS)** for anything multiplayer with many abilities (attributes, effects, tags, prediction built in). For small single-player games, the plain system here is faster to learn in any engine.

## Use this note when
- Your game has health, damage, speed, crit and the like, and items/upgrades/buffs change them.
- You need status effects (poison, slow, stun, shield) and abilities with cooldowns.
- You're building roguelite upgrades ("+10% damage", "attacks burn") or RPG equipment.
- Read instead: [[Inventory, Items and Crafting Systems in Godot and Unity]] for items and equipment slots (it feeds modifiers into this system); [[Game Maths Essentials]] for DPS/TTK and armour formulas; [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] for enemy decision-making; [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]] for a turn-based use of this system.

## Core model

| Concept | What it is | Example |
|---|---|---|
| Stat | Named number with a base value | `max_health = 100` |
| Modifier | `{ stat, op, value, source }` | `{ damage, add_pct, 0.10, "upgrade:sharp" }` |
| Op | How the modifier combines | `flat`, `add_pct`, `mul_pct`, `override` |
| Resource (vital) | A current value bounded by a stat | `health` (current) ≤ `max_health` (stat) |
| Effect | Timed bundle of modifiers/tags/ticks | "Burning: 5 dmg every 0.5 s for 3 s, tag `burning`" |
| Tag | String flag with a count | `stunned` (count 1 while any stun effect is active) |
| Ability | Action with cost, cooldown, targeting, effects | "Fireball: 20 mana, 4 s cooldown, applies Burning" |

### The formula
```text
if any override: value = last override (by priority)
else: value = (base + Σ flat) × (1 + Σ add_pct) × Π (1 + mul_pct)
final = clamp(value, stat.min, stat.max)
```

Why two kinds of percent: **additive %** from many small sources (+10%, +10%, +10% = +30%) keeps scaling linear and predictable; **multiplicative %** is for rare, big modifiers ("×1.5 while enraged") that should compound. Putting everything in multiplicative quickly breaks balance (ten +10% items = ×2.59).

| Ten "+10% damage" items | Result |
|---|---|
| All additive | ×2.0 |
| All multiplicative | ×2.59 |
| Twenty, additive | ×3.0 |
| Twenty, multiplicative | ×6.73 |

### Stacking rules for effects

| Rule | Behaviour | Use for |
|---|---|---|
| `refresh` | Re-applying resets duration; one instance | Slow, mark, most buffs |
| `stack` | Adds a stack (up to `max_stacks`); modifiers × stacks; duration refreshes or each stack has its own timer | Bleed, rage, poison in many ARPGs |
| `independent` | Each application is its own instance | DoTs from different players in co-op |
| `strongest` | Keep the highest magnitude; ignore weaker | Armour break, % slows (avoid 3 slows = 100%) |
| `ignore` | Can't re-apply while active | Invulnerability after hit, once-per-fight buffs |

Also decide **diminishing returns** for crowd control in PvP (each stun within 15 s lasts 50% as long, third is immune) and **caps** (movement slow max 70%, crit chance max 100%, cooldown reduction max 40%).

## Data definitions

### Godot 4.7 resources

Not run — check before use.

```gdscript
# res://scripts/stats/stat_def.gd
class_name StatDef
extends Resource
@export var id: StringName
@export var base := 0.0
@export var min_value := -INF
@export var max_value := INF
@export var integer := false
```

```gdscript
# res://scripts/stats/modifier.gd
class_name Modifier
extends Resource
enum Op { FLAT, ADD_PCT, MUL_PCT, OVERRIDE }
@export var stat: StringName
@export var op: Op = Op.FLAT
@export var value := 0.0
@export var priority := 0          # for overrides
var source: StringName = &""        # set at runtime, not saved in the def
```

```gdscript
# res://scripts/stats/effect_def.gd
class_name EffectDef
extends Resource
enum Stacking { REFRESH, STACK, INDEPENDENT, STRONGEST, IGNORE }
@export var id: StringName
@export var display_name := ""
@export var icon: Texture2D
@export var is_debuff := false
@export var duration := 0.0          # 0 = permanent until removed
@export var tick_interval := 0.0     # 0 = no ticks
@export var tick_damage := 0.0       # negative = heal
@export var modifiers: Array[Modifier] = []
@export var granted_tags: Array[StringName] = []
@export var blocked_by_tags: Array[StringName] = []   # e.g. immune.poison
@export var stacking: Stacking = Stacking.REFRESH
@export var max_stacks := 1
@export var magnitude := 1.0          # used by STRONGEST
```

### Unity 6 ScriptableObjects

Not run — check before use.

```csharp
using System;
using System.Collections.Generic;
using UnityEngine;

public enum ModOp { Flat, AddPct, MulPct, Override }
public enum Stacking { Refresh, Stack, Independent, Strongest, Ignore }

[Serializable]
public struct Modifier
{
    public string stat;
    public ModOp op;
    public float value;
    public int priority;
    [NonSerialized] public string source;
}

[CreateAssetMenu(menuName = "Game/Effect")]
public class EffectDef : ScriptableObject
{
    public string id;
    public string displayName;
    public Sprite icon;
    public bool isDebuff;
    public float duration;        // 0 = permanent
    public float tickInterval;    // 0 = none
    public float tickDamage;
    public List<Modifier> modifiers = new();
    public List<string> grantedTags = new();
    public List<string> blockedByTags = new();
    public Stacking stacking = Stacking.Refresh;
    public int maxStacks = 1;
    public float magnitude = 1f;
}
```

## The stat sheet

### Godot

Not run — check before use.

```gdscript
# res://scripts/stats/stat_sheet.gd — add as a child node of any actor
class_name StatSheet
extends Node

signal stat_changed(stat: StringName, value: float)
signal tags_changed

@export var defs: Array[StatDef] = []

var _base := {}          # stat -> float
var _mods := {}          # stat -> Array[Modifier]
var _cache := {}         # stat -> float
var _dirty := {}         # stat -> true
var _defs_by_id := {}
var _tags := {}          # tag -> count

func _ready() -> void:
	for d in defs:
		_defs_by_id[d.id] = d
		_base[d.id] = d.base
		_mods[d.id] = []
		_dirty[d.id] = true

func get_stat(stat: StringName) -> float:
	if _dirty.get(stat, false):
		_recompute(stat)
	return _cache.get(stat, 0.0)

func set_base(stat: StringName, value: float) -> void:
	_base[stat] = value
	_mark(stat)

func add_modifier(m: Modifier, source: StringName) -> void:
	var copy: Modifier = m.duplicate()
	copy.source = source
	(_mods[m.stat] as Array).append(copy)
	_mark(m.stat)

func remove_source(source: StringName) -> void:
	for stat in _mods:
		var list: Array = _mods[stat]
		var before := list.size()
		list = list.filter(func(x: Modifier): return x.source != source)
		_mods[stat] = list
		if list.size() != before:
			_mark(stat)

func add_tag(tag: StringName, n := 1) -> void:
	_tags[tag] = int(_tags.get(tag, 0)) + n
	if _tags[tag] <= 0:
		_tags.erase(tag)
	tags_changed.emit()

func has_tag(tag: StringName) -> bool:
	# Hierarchical: has_tag("immune") is true if "immune.fire" is present.
	if _tags.has(tag):
		return true
	var prefix := String(tag) + "."
	for t in _tags:
		if String(t).begins_with(prefix):
			return true
	return false

func _mark(stat: StringName) -> void:
	_dirty[stat] = true
	stat_changed.emit(stat, get_stat(stat))

func _recompute(stat: StringName) -> void:
	var def: StatDef = _defs_by_id.get(stat)
	var base: float = _base.get(stat, 0.0)
	var flat := 0.0
	var add_pct := 0.0
	var mul := 1.0
	var override_mod: Modifier = null
	for m: Modifier in _mods.get(stat, []):
		match m.op:
			Modifier.Op.FLAT: flat += m.value
			Modifier.Op.ADD_PCT: add_pct += m.value
			Modifier.Op.MUL_PCT: mul *= 1.0 + m.value
			Modifier.Op.OVERRIDE:
				if override_mod == null or m.priority >= override_mod.priority:
					override_mod = m
	var v := override_mod.value if override_mod else (base + flat) * (1.0 + add_pct) * mul
	if def:
		v = clampf(v, def.min_value, def.max_value)
		if def.integer:
			v = roundf(v)
	_cache[stat] = v
	_dirty[stat] = false
```

### Vitals (current health/mana)
Keep current values separate from stats: `health` is a number clamped to `get_stat(&"max_health")`. When `max_health` changes, keep the **percentage** (common in RPGs) or the **missing amount** (common in roguelites) — pick one and be consistent.

```gdscript
# Not run — check before use. res://scripts/stats/vitals.gd
class_name Vitals
extends Node
signal health_changed(current: float, max_value: float)
signal died

@export var sheet: StatSheet
var health := 0.0
var shield := 0.0

func _ready() -> void:
	health = sheet.get_stat(&"max_health")
	sheet.stat_changed.connect(_on_stat)

func _on_stat(stat: StringName, value: float) -> void:
	if stat == &"max_health":
		health = minf(health, value)   # keep current, clamp down
		health_changed.emit(health, value)

func apply_damage(amount: float) -> float:
	if amount <= 0.0 or health <= 0.0:
		return 0.0
	var absorbed := minf(shield, amount)
	shield -= absorbed
	var dealt := minf(health, amount - absorbed)
	health -= dealt
	health_changed.emit(health, sheet.get_stat(&"max_health"))
	if health <= 0.0:
		died.emit()
	return dealt

func heal(amount: float) -> void:
	health = minf(health + amount * (1.0 + sheet.get_stat(&"healing_received_pct")), sheet.get_stat(&"max_health"))
	health_changed.emit(health, sheet.get_stat(&"max_health"))
```

## Effects runtime

Not run — check before use.

```gdscript
# res://scripts/stats/effect_host.gd — child of an actor, next to StatSheet and Vitals
class_name EffectHost
extends Node

signal effects_changed

@export var sheet: StatSheet
@export var vitals: Vitals

class Instance:
	var def: EffectDef
	var source_actor: Node
	var remaining := 0.0
	var tick_timer := 0.0
	var stacks := 1
	var uid: StringName

var _active: Array[Instance] = []
var _counter := 0

func apply(def: EffectDef, source_actor: Node = null) -> bool:
	for t in def.blocked_by_tags:
		if sheet.has_tag(t):
			return false
	var existing: Instance = null
	for i in _active:
		if i.def.id == def.id and (def.stacking != EffectDef.Stacking.INDEPENDENT):
			existing = i
			break
	if existing:
		match def.stacking:
			EffectDef.Stacking.IGNORE:
				return false
			EffectDef.Stacking.REFRESH:
				existing.remaining = def.duration
				effects_changed.emit()
				return true
			EffectDef.Stacking.STACK:
				existing.remaining = def.duration
				if existing.stacks < def.max_stacks:
					existing.stacks += 1
					_apply_mods(existing, 1)   # add one more copy of modifiers
				effects_changed.emit()
				return true
			EffectDef.Stacking.STRONGEST:
				if def.magnitude <= existing.def.magnitude:
					return false
				_remove(existing)
	var inst := Instance.new()
	inst.def = def
	inst.source_actor = source_actor
	inst.remaining = def.duration
	inst.tick_timer = def.tick_interval
	_counter += 1
	inst.uid = StringName("fx:%s:%d" % [def.id, _counter])
	_active.append(inst)
	_apply_mods(inst, 1)
	for t in def.granted_tags:
		sheet.add_tag(t)
	effects_changed.emit()
	return true

func _apply_mods(inst: Instance, copies: int) -> void:
	for c in copies:
		for m in inst.def.modifiers:
			sheet.add_modifier(m, inst.uid)

func _remove(inst: Instance) -> void:
	sheet.remove_source(inst.uid)
	for t in inst.def.granted_tags:
		sheet.add_tag(t, -1)
	_active.erase(inst)
	effects_changed.emit()

func remove_by_id(id: StringName) -> void:
	for i in _active.duplicate():
		if i.def.id == id:
			_remove(i)

func cleanse(debuffs_only := true) -> void:
	for i in _active.duplicate():
		if not debuffs_only or i.def.is_debuff:
			_remove(i)

func _physics_process(delta: float) -> void:
	for i in _active.duplicate():
		if i.def.tick_interval > 0.0:
			i.tick_timer -= delta
			while i.tick_timer <= 0.0 and i.def.tick_interval > 0.0:
				i.tick_timer += i.def.tick_interval
				var dmg := i.def.tick_damage * i.stacks
				if dmg > 0.0:
					vitals.apply_damage(dmg)
				elif dmg < 0.0:
					vitals.heal(-dmg)
		if i.def.duration > 0.0:
			i.remaining -= delta
			if i.remaining <= 0.0:
				_remove(i)

func list() -> Array[Instance]:
	return _active
```

`_physics_process` uses the fixed physics step, so tick timing is deterministic for a given frame rate setting, and pausing the tree pauses effects. Use `while` for ticks so a long frame doesn't lose ticks.

## Damage pipeline

A single function turns "attacker hits defender with X" into a final number. Keep it in one place so crits, armour, resistances and shields are consistent.

```text
raw = ability.base_damage + attacker.attack × ability.scaling
raw ×= (1 + attacker.damage_pct + attacker.<element>_damage_pct)
crit? (roll < attacker.crit_chance) → raw ×= attacker.crit_multiplier
mitigation: raw × 100 / (100 + max(defender.armour − attacker.armour_pen, 0))     # diminishing armour
raw ×= (1 − clamp(defender.<element>_resist, −1, 0.75))
raw ×= defender.damage_taken_mult (vulnerable debuff, assists)
shield absorbs → health takes the rest
on_hit triggers (attacker), on_damaged triggers (defender) — with a recursion guard
```

The armour formula `100 / (100 + armour)` gives diminishing returns (100 armour = 50% reduction, 300 = 75%); see [[Game Maths Essentials]] for alternatives. **Recursion guard:** "on hit, deal 10% damage" must not trigger itself; pass a `depth` or `is_proc` flag and skip triggers when set.

Not run — check before use.

```gdscript
# res://scripts/combat/damage.gd
class_name Damage
extends RefCounted

class Hit:
	var amount := 0.0
	var element: StringName = &"physical"
	var crit := false
	var is_proc := false
	var source: Node
	var target: Node

static var rng := RandomNumberGenerator.new()   # seed it for replays/tests

static func resolve(attacker: StatSheet, defender: StatSheet, defender_vitals: Vitals, base: float, scaling: float, element: StringName, is_proc := false) -> Hit:
	var h := Hit.new()
	h.element = element
	h.is_proc = is_proc
	var raw := base + attacker.get_stat(&"attack") * scaling
	raw *= 1.0 + attacker.get_stat(&"damage_pct") + attacker.get_stat(StringName("%s_damage_pct" % element))
	if rng.randf() < clampf(attacker.get_stat(&"crit_chance"), 0.0, 1.0):
		raw *= maxf(attacker.get_stat(&"crit_mult"), 1.0)
		h.crit = true
	var armour := maxf(defender.get_stat(&"armour") - attacker.get_stat(&"armour_pen"), 0.0)
	if element == &"physical":
		raw *= 100.0 / (100.0 + armour)
	raw *= 1.0 - clampf(defender.get_stat(StringName("%s_resist" % element)), -1.0, 0.75)
	raw *= maxf(defender.get_stat(&"damage_taken_mult"), 0.0) if defender.get_stat(&"damage_taken_mult") != 0.0 else 1.0
	if defender.has_tag(&"invulnerable"):
		raw = 0.0
	h.amount = defender_vitals.apply_damage(raw)
	return h
```

Give every actor a `damage_taken_mult` stat with base 1.0 so the guard expression isn't needed; it's shown here so missing stats don't zero all damage (a classic bug: a missing multiplier stat returns 0).

## Abilities

### Definition

| Field | Example |
|---|---|
| `id`, `name`, `icon`, `description` | `fireball` |
| `cost` | `{ mana: 20 }` |
| `cooldown` | 4.0 s (reduced by `cooldown_reduction`, capped at 40%) |
| `charges` | 1 (2 for dashes) |
| `cast_time` | 0.5 s (0 = instant); interrupted by `stunned`/`silenced` tags |
| `targeting` | `self`, `direction`, `point`, `unit`, `area` |
| `range` | 12 m |
| `blocked_by` | `[stunned, silenced]` |
| `requires` | `[weapon.staff]` |
| `effects_on_target` | `[Burning]`, damage 30 + 0.8 × attack |
| `effects_on_self` | `[]` |
| `tags_while_casting` | `[casting]` (enemies can interrupt) |

### Runner (Unity 6 C#)

Not run — check before use. Uses a C# `StatSheet` with the same API as the Godot one (`Get`, `HasTag`, `AddTag`).

```csharp
using System.Collections.Generic;
using UnityEngine;

[CreateAssetMenu(menuName = "Game/Ability")]
public class AbilityDef : ScriptableObject
{
    public string id;
    public float manaCost;
    public float cooldown = 4f;
    public int charges = 1;
    public float castTime;
    public float range = 12f;
    public List<string> blockedBy = new() { "stunned", "silenced" };
    public List<string> requires = new();
    public float baseDamage;
    public float scaling;
    public string element = "physical";
    public List<EffectDef> onTarget = new();
    public List<EffectDef> onSelf = new();
}

public enum CastResult { Ok, OnCooldown, NoMana, Blocked, MissingRequirement, OutOfRange, Busy }

public class AbilityRunner : MonoBehaviour
{
    [SerializeField] StatSheet sheet;
    [SerializeField] Vitals vitals;          // has Mana and SpendMana(float)
    [SerializeField] EffectHost effects;

    class State { public int charges; public float rechargeLeft; }
    readonly Dictionary<AbilityDef, State> _state = new();
    AbilityDef _casting; GameObject _castTarget; float _castLeft;

    State StateOf(AbilityDef a)
    {
        if (!_state.TryGetValue(a, out var s)) _state[a] = s = new State { charges = a.charges };
        return s;
    }

    public float CooldownRemaining(AbilityDef a) => StateOf(a).charges > 0 ? 0f : StateOf(a).rechargeLeft;

    public CastResult TryCast(AbilityDef a, GameObject target)
    {
        if (_casting != null) return CastResult.Busy;
        foreach (var t in a.blockedBy) if (sheet.HasTag(t)) return CastResult.Blocked;
        foreach (var t in a.requires) if (!sheet.HasTag(t)) return CastResult.MissingRequirement;
        var s = StateOf(a);
        if (s.charges <= 0) return CastResult.OnCooldown;
        if (vitals.Mana < a.manaCost) return CastResult.NoMana;
        if (target != null && Vector3.Distance(transform.position, target.transform.position) > a.range) return CastResult.OutOfRange;

        // Commit: spend first, then start (no frame between check and spend).
        vitals.SpendMana(a.manaCost);
        s.charges--;
        if (s.rechargeLeft <= 0f) s.rechargeLeft = EffectiveCooldown(a);
        if (a.castTime > 0f)
        {
            _casting = a; _castTarget = target; _castLeft = a.castTime;
            sheet.AddTag("casting");
        }
        else Resolve(a, target);
        return CastResult.Ok;
    }

    float EffectiveCooldown(AbilityDef a) => a.cooldown * (1f - Mathf.Clamp(sheet.Get("cooldown_reduction"), 0f, 0.4f));

    void Update()
    {
        float dt = Time.deltaTime;
        foreach (var (a, s) in _state)
        {
            if (s.charges >= a.charges) continue;
            s.rechargeLeft -= dt;
            if (s.rechargeLeft <= 0f)
            {
                s.charges++;
                s.rechargeLeft = s.charges < a.charges ? EffectiveCooldown(a) : 0f;
            }
        }
        if (_casting == null) return;
        // Interrupt: a stun/silence during the cast cancels it (cost is not refunded — design choice).
        foreach (var t in _casting.blockedBy)
            if (sheet.HasTag(t)) { EndCast(); return; }
        _castLeft -= dt;
        if (_castLeft <= 0f) { var a = _casting; var tgt = _castTarget; EndCast(); Resolve(a, tgt); }
    }

    void EndCast() { _casting = null; _castTarget = null; sheet.AddTag("casting", -1); }

    void Resolve(AbilityDef a, GameObject target)
    {
        foreach (var e in a.onSelf) effects.Apply(e, gameObject);
        if (target == null || !target.TryGetComponent<StatSheet>(out var defSheet)) return;
        var defVitals = target.GetComponent<Vitals>();
        Damage.Resolve(sheet, defSheet, defVitals, a.baseDamage, a.scaling, a.element);
        if (target.TryGetComponent<EffectHost>(out var host))
            foreach (var e in a.onTarget) host.Apply(e, gameObject);
    }
}
```

Note: iterating `_state` while modifying values of its entries is fine (the dictionary's keys don't change). In Unity, the Godot `StatSheet`/`EffectHost` translate 1:1 to MonoBehaviours with `Dictionary<string, List<Modifier>>`.

## Unreal: Gameplay Ability System map

| This note | GAS |
|---|---|
| StatSheet stats | `UAttributeSet` with `FGameplayAttributeData` (BaseValue + CurrentValue) |
| Modifier ops | Gameplay Effect modifiers: Add, Multiply, Divide, Override (plus "Add (Final)" etc. in newer versions — check docs) |
| Effect (duration, period, stacking) | `UGameplayEffect` with Duration Policy (Instant/HasDuration/Infinite), Period, Stacking settings |
| Tags | `FGameplayTag` / `FGameplayTagContainer` (hierarchical by design: `Status.Stunned`) |
| Ability | `UGameplayAbility` with Cost and Cooldown effects, activation tags, blocking tags |
| Damage pipeline | `UGameplayEffectExecutionCalculation` (ExecCalc) or Modifier Magnitude Calculation |
| Owner component | `UAbilitySystemComponent` on the actor or PlayerState |
| Networking | Built-in replication and **client prediction** of abilities |

When to use GAS: multiplayer action games, many abilities, team with C++ capacity. When not: tiny single-player games, jam games, Blueprint-only teams new to Unreal (GAS needs C++ setup for attribute sets; community docs such as tranek's GASDocumentation on GitHub are the usual learning path). Lyra (Epic's sample) uses GAS and is a good reference.

## UI for stats and effects

| Element | Rule |
|---|---|
| Buff bar | Icons with radial or bar timer; stacks as a number; debuffs on a separate row or red border; tooltip on hover/focus |
| Ability bar | Cooldown sweep + seconds remaining below 10 s; greyed when blocked; red flash when no mana; charges as a small number |
| Tooltips | Show **computed** values ("Deals 42 fire damage") from the same pipeline, plus the base formula in an advanced view |
| Stat screen | Final value, with breakdown on hover: base, flat, additive %, multiplicative %, sources |
| Floating text | Damage numbers by element colour + icon (not colour alone; see [[Game Accessibility Implementation in Godot, Unity and Unreal]]) |

A breakdown helper that lists modifiers by source makes balancing and bug reports much easier; expose it in a debug overlay ([[Performance and Profiling in Engines]] has a debug overlay pattern).

## Saving
Save **sources**, not modifiers: equipped items, picked upgrades, permanent unlocks, and active timed effects as `{ effect_id, remaining, stacks }`. On load, rebuild modifiers by re-applying sources. Never save cached final values. Effect and stat IDs are stable strings ([[Save Systems and Settings Menus]]).

## Decision guide

| If... | Then |
|---|---|
| Few stats, no buffs (arcade) | Plain fields; skip this system |
| Roguelite upgrades | StatSheet + modifiers with `source = upgrade id`; additive % default |
| RPG with gear | StatSheet + item sources; effects for consumables and skills |
| Action game with status effects | Full effects runtime with tags and stacking rules |
| PvP | Diminishing returns on crowd control, caps, server-side resolution ([[Multiplayer Netcode]]) |
| Unreal multiplayer | GAS |
| Turn-based | Same model, but durations in **turns** and ticks on turn start/end ([[Turn-Based Tactics Combat Walkthrough in Godot and Unity]]) |
| Persistent/offline buffs (mobile, bots, web) | Store `expires_at` timestamps instead of countdown timers |

## What great looks like

| Area | Quality bar |
|---|---|
| Correctness | One formula, one order, unit-tested: e.g. base 10, +5 flat, +20% and +30% additive, ×1.5 multiplicative = (15 × 1.5) × 1.5 = 33.75 |
| Data | Every stat, effect and ability is a resource/asset with a stable ID; no magic numbers in ability code |
| Stacking | Every effect has an explicit stacking rule and max stacks; re-applying 100 times never exceeds the cap |
| Removal | Unequipping an item or ending an effect removes exactly its modifiers (source-based), verified by a test that equips/unequips 1,000 times with no drift |
| Performance | Stats recompute only when dirty; 500 actors with 10 effects each run under 1 ms/frame for the effects update on desktop |
| UI | Tooltips show computed numbers; buff bar shows time and stacks; stat breakdown available |
| Saves | Active effects survive save/load with remaining time and stacks |

## Worked example: Orb Rush upgrades as modifiers

Orb Rush's "pick 1 of 3" upgrades ([[Build a Small Game Start to Finish in Godot]]) currently change player fields directly. Moving them onto a StatSheet:

1. **Stats on the player:** `move_speed` (base 220), `dash_cooldown` (1.2, min 0.4), `magnet_radius` (40), `orb_value_pct` (0), `max_health` (3, integer).
2. **Upgrades become modifier lists** in the existing `Upgrade` resource: "Swift Boots" = `{ move_speed, ADD_PCT, 0.15 }`; "Magnet" = `{ magnet_radius, FLAT, 30 }`; "Overclock" = `{ dash_cooldown, ADD_PCT, -0.2 }`; "Greed" = `{ orb_value_pct, FLAT, 0.25 }` + `{ max_health, FLAT, -1 }` (a trade-off).
3. **Applying:** `sheet.add_modifier(m, &"upgrade:%s:%d" % [upgrade.id, pick_index])` so picking the same upgrade twice stacks additively and stays removable.
4. **Reading:** the player reads `sheet.get_stat(&"move_speed")` in `_physics_process` (cached, so cheap); the magnet `CollisionShape2D` radius updates on `stat_changed`.
5. **Effects:** a "Frenzy" pickup applies `EffectDef` `frenzy` (5 s, `REFRESH`, `{ move_speed, MUL_PCT, 0.3 }`, tag `frenzy`) and the HUD shows a buff icon with a timer.
6. **Caps:** `dash_cooldown` min 0.4 prevents infinite dashing after 5 Overclocks.
7. **Tests (GUT, [[Game Testing and QA]]):** formula test above; pick Swift Boots 3× → speed = 220 × 1.45; apply Frenzy twice → one instance, refreshed; remove all upgrade sources at run end → speed back to 220.

## Second worked example: timed buffs in a Discord RPG bot (TypeScript)

A Discord bot has no frame loop and must survive restarts, so effects use **expiry timestamps**, and stats are computed on demand.

Not run — check before use.

```ts
// stats.ts — Node 22 + better-sqlite3
import Database from "better-sqlite3";

type Op = "flat" | "addPct" | "mulPct";
interface Mod { stat: string; op: Op; value: number }
interface EffectDef { id: string; durationMs: number; mods: Mod[]; stacking: "refresh" | "stack" | "strongest"; maxStacks: number; magnitude: number }

export const EFFECTS: Record<string, EffectDef> = {
  well_fed: { id: "well_fed", durationMs: 60 * 60_000, mods: [{ stat: "xp", op: "addPct", value: 0.1 }], stacking: "refresh", maxStacks: 1, magnitude: 1 },
  rage: { id: "rage", durationMs: 10 * 60_000, mods: [{ stat: "attack", op: "addPct", value: 0.05 }], stacking: "stack", maxStacks: 5, magnitude: 1 },
  elixir_ii: { id: "elixir_ii", durationMs: 30 * 60_000, mods: [{ stat: "attack", op: "mulPct", value: 0.2 }], stacking: "strongest", maxStacks: 1, magnitude: 2 },
};
const BASE: Record<string, number> = { attack: 10, xp: 1 };

const db = new Database("rpg.db");
db.exec(`CREATE TABLE IF NOT EXISTS effects(user TEXT, effect TEXT, stacks INTEGER, expires_at INTEGER, PRIMARY KEY(user, effect));`);

export function applyEffect(user: string, id: string, now = Date.now()): string {
  const def = EFFECTS[id];
  if (!def) throw new Error("unknown effect");
  const row = db.prepare(`SELECT stacks, expires_at FROM effects WHERE user=? AND effect=?`).get(user, id) as { stacks: number; expires_at: number } | undefined;
  const active = row && row.expires_at > now;
  const stacks = !active ? 1 : def.stacking === "stack" ? Math.min(row!.stacks + 1, def.maxStacks) : row!.stacks;
  db.prepare(`INSERT INTO effects VALUES(?,?,?,?) ON CONFLICT(user,effect) DO UPDATE SET stacks=excluded.stacks, expires_at=excluded.expires_at`)
    .run(user, id, stacks, now + def.durationMs);
  return `${id} x${stacks} until <t:${Math.floor((now + def.durationMs) / 1000)}:R>`;
}

export function getStat(user: string, stat: string, now = Date.now()): number {
  const rows = db.prepare(`SELECT effect, stacks FROM effects WHERE user=? AND expires_at > ?`).all(user, now) as { effect: string; stacks: number }[];
  let flat = 0, addPct = 0, mul = 1;
  // "strongest": only the highest-magnitude effect per stat+op family counts.
  const strongest = new Map<string, { mag: number; mods: Mod[] }>();
  for (const r of rows) {
    const def = EFFECTS[r.effect];
    if (!def) continue;
    if (def.stacking === "strongest") {
      const key = def.mods.map((m) => m.stat + m.op).join("|");
      const cur = strongest.get(key);
      if (!cur || def.magnitude > cur.mag) strongest.set(key, { mag: def.magnitude, mods: def.mods });
      continue;
    }
    for (const m of def.mods) if (m.stat === stat) {
      const v = m.value * r.stacks;
      if (m.op === "flat") flat += v; else if (m.op === "addPct") addPct += v; else mul *= 1 + v;
    }
  }
  for (const { mods } of strongest.values()) for (const m of mods) if (m.stat === stat) {
    if (m.op === "flat") flat += m.value; else if (m.op === "addPct") addPct += m.value; else mul *= 1 + m.value;
  }
  return ((BASE[stat] ?? 0) + flat) * (1 + addPct) * mul;
}

// Housekeeping: delete expired rows hourly (correctness doesn't depend on it).
export const purge = () => db.prepare(`DELETE FROM effects WHERE expires_at <= ?`).run(Date.now());
```

Same formula, same stacking rules; durations are timestamps checked at read time, so restarts and offline time are free. Discord's `<t:unix:R>` renders "in 59 minutes" in each user's locale.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Mutating the stat directly (`speed *= 1.2`) for buffs | Can't remove cleanly; floating drift after many applies | Modifiers with sources; recompute |
| All percentages multiplicative | Exponential power creep | Additive % by default; multiplicative for rare effects |
| No stacking rule | Re-applying a buff stacks forever | Explicit rule + max stacks |
| Recomputing every stat every frame | Wasted CPU with many actors | Dirty flags |
| Effects ticking with `_process` and `delta` without catch-up | Lost ticks at low FPS | Accumulator `while` loop in physics step |
| Missing multiplier stat returns 0 | All damage becomes 0 | Defaults of 1.0 for multipliers, or explicit base stats for every actor |
| Saving computed stats | Wrong values after balance patches | Save sources and rebuild |
| Proc effects that trigger themselves | Infinite loops or huge spikes | `is_proc` flag / depth guard |
| Checking specific effects for "can act" | Every new CC needs code changes | Tags: `stunned`, `silenced`, `rooted` |
| Cooldowns using wall clock in a pausable game | Cooldowns tick during pause | Game time; timestamps only for persistent timers |
| Uncapped cooldown reduction or slow | 0-second cooldowns, frozen enemies | Caps in stat defs (min/max) |

## FAQ

**Q: Should max health changes heal the player?**
Most games: gaining max health also adds the same amount to current health; losing it clamps. Pick one rule and apply it everywhere.

**Q: How do I show "+15% speed" when the real effect is multiplicative?**
Tooltips should show the effect on the final number ("Speed 220 → 253") rather than the raw modifier, especially when operations differ.

**Q: ECS or this component approach?**
Both work. In ECS, stats are components, modifiers are buffers, and a system recomputes dirty stat sets ([[Game Programming Patterns]]). For hundreds of actors this component approach is fine; ECS helps at thousands.

**Q: Where does the random crit roll come from in multiplayer?**
The server (or a seeded RNG shared deterministically in lockstep). Never let the client roll crits in competitive games.

**Q: Are durations reduced by "tenacity"-style stats?**
Apply duration modifiers at application time: `duration × (1 − clamp(tenacity, 0, 0.6))` for debuffs with the `cc` tag.

## Pitfalls
- **Duplicated modifier resources** sharing state: always copy (`duplicate()`) before assigning a runtime `source`.
- **Integer stats** (max health 3) with percentage modifiers round unexpectedly; use flat modifiers for small integer stats.
- **Order dependence** in `remove_source` loops: iterate over a copy.
- **Effects on dead actors**: clear effects on death or ticks keep "killing" the corpse.
- **Pausing**: game-time effects should pause with the game; real-time ones (daily buffs) shouldn't — keep them separate.
- **Floating-point equality** in tests: compare with a tolerance.

## Unverified / changes fast
- GAS modifier operation names in UE 5.8 (newer versions added more ops) — check the Gameplay Effects docs.
- Performance figure (500 actors × 10 effects < 1 ms) is an estimate, not measured.
- Godot `Resource.duplicate()` behaviour with nested arrays of resources (deep vs shallow) changed in 4.x releases; check `duplicate_deep` availability in your version.

## Real-world references
- **Path of Exile**: the "increased" (additive) vs "more" (multiplicative) distinction, the clearest public example of the formula here.
- **League of Legends / Dota 2**: tenacity, crowd-control diminishing returns, cooldown reduction caps.
- **Slay the Spire**: turn-based buffs/debuffs with stacks (Strength, Vulnerable, Weak) — durations in turns.
- **Lyra** (Epic sample) and tranek's GASDocumentation: Unreal GAS reference implementations.
- **Hades**: boons as modifier sources with clear rarity tiers.

## Sources
- Unreal Gameplay Ability System overview: https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-ability-system-for-unreal-engine (from knowledge; not re-fetched 2026-12-01)
- GASDocumentation (community): https://github.com/tranek/GASDocumentation (from knowledge)
- Godot Resources: https://docs.godotengine.org/en/stable/tutorials/scripting/resources.html (from knowledge)
- Unity ScriptableObject: https://docs.unity3d.com/Manual/class-ScriptableObject.html (from knowledge)
- Path of Exile wiki on modifiers ("increased" vs "more"): https://www.poewiki.net/wiki/Modifier (from knowledge)

## Related
- [[Inventory, Items and Crafting Systems in Godot and Unity]] · [[Game Maths Essentials]] · [[Game Programming Patterns]]
- [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]] · [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] · [[Physics and Collision Basics]]
- [[Game UI Implementation in Engines]] · [[Save Systems and Settings Menus]] · [[Game Testing and QA]] · [[Unreal Engine 5 Overview]]
- [[Core Loops, Progression and Rewards]] · [[Game Architecture - Loop, Systems and ECS]]
- [[Game Engines & Gamedev MOC]]
