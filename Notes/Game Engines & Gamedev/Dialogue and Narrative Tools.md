---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, narrative, dialogue, ink, yarn-spinner, godot, unity]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Dialogue and narrative in games: Ink, Yarn Spinner 3, Dialogue Manager and Dialogic 2 compared, branching structures that stay writable, game state and saves, localisation, dialogue UI with reading-speed numbers, a complete data-driven quest system in GDScript, Yarn commands in C#, an Ink-powered Discord bot story example, a quality bar and common AI mistakes."
use-when: ["adding conversations, choices or quests to a game", "picking between Ink, Yarn Spinner, Dialogic and Dialogue Manager", "connecting dialogue variables to inventory, quests and saves", "planning branching structure without a combinatorial explosion", "preparing dialogue for translation and voice-over", "building a dialogue box with typewriter text, skip and history"]
stack: [godot, gdscript, unity, csharp, ink, yarn-spinner]
level: intermediate
verified: 2026-11-28
---

# Dialogue and Narrative Tools

How to get writing into a game without hard-coding strings: which scripting tool to use, how branching is structured so it stays writable, how dialogue state talks to game state and saves, and how to prepare for translation. UI layout basics are in [[Game UI Implementation in Engines]]; translation workflow in [[Localisation for Desktop Apps]].

> [!summary] TL;DR
> - **Ink** (inkle, MIT): a writer-first text language with the Inky editor, compiled to JSON; official Unity integration; C# runtime works anywhere .NET runs (including Godot .NET via the GodotInk plugin). Best for text-heavy, choice-rich games.
> - **Yarn Spinner 3** (released 2025-05-16; Unity 3.2 on 2026-03-27, 3.3 with a rewritten VM next): screenplay-like nodes, `<<commands>>`, line tags for localisation, storylets/saliency in v3. Best for character conversations in Unity; Godot C# port exists, GDScript version was heading to beta mid-2026.
> - **Godot-native**: **Dialogue Manager** (Nathan Hoad, `.dialogue` text files, stable, code-friendly) or **Dialogic 2** (visual timeline editor, characters and portraits; still **alpha** at 2.0 Alpha 20, needs Godot 4.5+, 4.6 recommended).
> - Keep **game state in the game** and expose it to dialogue through variables, functions and commands; save the dialogue VM state alongside your own save ([[Save Systems and Settings Menus]]).
> - Structure with **branch-and-bottleneck**, hubs and **storylets**, not a growing tree. Give every line a **stable ID** from day one for localisation and voice-over.

## Use this note when
- Your game has NPC conversations, choices, quest text or a narrative layer.
- You are deciding whether to write your own system (usually: don't, unless it's barks only).
- You are planning translation or VO.
- Read instead: [[Game UI Implementation in Engines]] (layout, theming, controller focus), [[Fonts & Typography]] (readable fonts and CJK coverage), [[Core Loops, Progression and Rewards]] (quest rewards and pacing).

## 1. Tool comparison

| | Ink | Yarn Spinner 3 | Dialogue Manager (Godot) | Dialogic 2 (Godot) | Twine | articy:draft |
|---|---|---|---|---|---|---|
| Authoring | Text (Inky editor, VS Code ext.) | Text (VS Code ext., Try Yarn Spinner web) | Text in Godot editor | Visual timeline + text | Visual story map | Visual database tool |
| Engines | Unity (official), C# anywhere, inkjs, Unreal (Inkpot plugin), Godot .NET (GodotInk) | Unity (main), Godot C#, Godot GDScript (beta-ish), Unreal (WIP) | Godot 4 (GDScript and C#) | Godot 4.5+ | Web; export to Harlowe/SugarCube; prototyping | Unity/Unreal plugins, JSON export |
| Licence/price | MIT, free | MIT core, free; some paid add-ons (**unverified** current list) | MIT, free | MIT, free | Free | Paid (free tier, **unverified** limits) |
| Strengths | Weave syntax, state tracking, read counts, tunnels, threads, lists | Readable scripts, line tags, commands, storylets, Unity Localization integration | Fast, simple, balloons, mutations, translation via CSV/PO | Non-coders, characters/portraits/styles built in | Fast prototyping | Big teams, entity databases, flow charts |
| Weaknesses | No built-in localisation; Godot needs .NET | Godot GDScript support newer | Godot only | Alpha API churn | Not a runtime for engines | Cost, heavyweight |
| Shipped in (public) | 80 Days, Heaven's Vault, Overboard!, A Highland Song | Night in the Woods, A Short Hike, DREDGE | Many Godot indies (**unverified** titles) | Many Godot indies (**unverified** titles) | Interactive fiction | Disco Elysium (articy, widely reported) |

Rule of thumb for a Godot 4 developer who also knows C#: **Dialogue Manager** for most Godot games; **Ink via GodotInk** (or Ink in Unity) when the writing is the game; **Yarn Spinner** in Unity for character dialogue; Dialogic if a non-programmer co-writer wants a visual tool and you accept alpha churn.

## 2. Branching structures that stay writable

| Structure | Shape | Cost | Use for |
|---|---|---|---|
| Linear with flavour choices | Choices change one reply, then rejoin | Low | Most games |
| **Branch and bottleneck** | Branches, then converge at key beats; remember flags | Medium | Story games with consequences |
| **Hub and spoke** | A hub of topics you can ask in any order | Low–medium | NPC conversations, investigation |
| Parallel paths | 2–3 long routes, shared skeleton | High | Route-based visual novels |
| **Storylets / quality-based** | Small scenes unlocked by state ("qualities"), picked by availability | Scales well | Open-ended, systemic, roguelite narrative (Hades-style reactive lines) |
| Full tree (time cave) | Every choice splits forever | Explodes | Avoid |

Practical rules:
- Most choices should be **expressive** (how you say it) rather than **consequential**; save consequential ones for a few big moments and show the consequence clearly.
- **Delayed consequences** feel powerful: set a flag now, acknowledge it 20 minutes later.
- Use **read counts** (Ink) or `visited()` (Yarn) so NPCs don't repeat themselves: "As I said before..."
- Write barks (one-liners triggered by events) as storylets with conditions and cooldowns, not as conversations.

## 3. Ink

Not run — check before use.

```ink
VAR gold = 10
VAR met_smith = false
EXTERNAL give_item(item_id)

=== smithy ===
{ not met_smith: Brakka wipes her hands on her apron. #speaker:brakka #portrait:neutral }
~ met_smith = true
"What do you need?" #speaker:brakka
* [Ask about the broken sword] -> sword
+ [Buy a whetstone (5 gold)]
    { gold >= 5:
        ~ gold -= 5
        ~ give_item("whetstone")
        "Keep it sharp." #speaker:brakka
    - else:
        "Come back with coin." #speaker:brakka #portrait:annoyed
    }
    -> smithy
+ [Leave] -> END

= sword
"That blade? Bring me star iron and I'll see." #speaker:brakka
-> smithy
```

Syntax reminders: `===` knot, `=` stitch, `*` choice shown once, `+` sticky choice, `[text]` hides choice text from the output, `->` divert, `-` gather, `~` logic line, `{cond: a - else: b}` conditional, `#` starts a tag (used here for speaker and portrait metadata), `EXTERNAL` declares a game function.

Unity runner (ink-unity-integration compiles `.ink` to JSON `TextAsset` automatically):

Not run — check before use.

```csharp
using System;
using System.Collections.Generic;
using Ink.Runtime;
using UnityEngine;

public class InkDialogue : MonoBehaviour
{
    [SerializeField] TextAsset inkJson;
    public event Action<string, string> OnLine;               // speaker, text
    public event Action<List<Choice>> OnChoices;
    public event Action OnEnd;
    Story _story;

    void Awake()
    {
        _story = new Story(inkJson.text);
        _story.BindExternalFunction("give_item", (string id) => Inventory.Add(id));
        _story.ObserveVariable("gold", (name, value) => Wallet.Gold = (int)value);
    }

    public void StartAt(string knot)
    {
        _story.variablesState["gold"] = Wallet.Gold;           // push game state in
        _story.ChoosePathString(knot);
        Continue();
    }

    public void Continue()
    {
        if (_story.canContinue)
        {
            string text = _story.Continue().Trim();
            OnLine?.Invoke(TagValue("speaker") ?? "", text);
            return;
        }
        if (_story.currentChoices.Count > 0) OnChoices?.Invoke(_story.currentChoices);
        else OnEnd?.Invoke();
    }

    public void Choose(int index) { _story.ChooseChoiceIndex(index); Continue(); }

    string TagValue(string key)
    {
        foreach (var tag in _story.currentTags)
        {
            var parts = tag.Split(':', 2);
            if (parts.Length == 2 && parts[0].Trim() == key) return parts[1].Trim();
        }
        return null;
    }

    // Save/load the whole Ink state (visit counts, variables, position)
    public string SaveState() => _story.state.ToJson();
    public void LoadState(string json) => _story.state.LoadJson(json);
}

public static class Inventory { public static void Add(string id) => Debug.Log($"Got {id}"); }
public static class Wallet { public static int Gold = 10; }
```

Godot: **GodotInk** (paulloz) wraps the C# runtime for Godot .NET projects; the GDScript port (inkgd) was the non-.NET route but its maintenance status is **unverified**. Web export of Godot C# was still limited in 4.x, so Ink-in-Godot implies desktop builds ([[Godot 4 Crash Course]]).

## 4. Yarn Spinner 3

Not run — check before use.

```yarn
title: Smith
---
<<declare $gold = 10>>
<<if visited("Smith") == false>>
Brakka: You're new. #line:smith_intro
<<endif>>
Brakka: What do you need? #line:smith_ask
-> Ask about the broken sword #line:smith_opt_sword
    <<jump SmithSword>>
-> Buy a whetstone (5 gold) <<if $gold >= 5>> #line:smith_opt_buy
    <<set $gold to $gold - 5>>
    <<give_item whetstone>>
    Brakka: Keep it sharp. #line:smith_sold
-> Leave #line:smith_opt_leave
===
title: SmithSword
---
Brakka: Bring me star iron and I'll see. #line:smith_sword
===
```

Every line ends with a `#line:` ID (the Yarn tooling can add them automatically); that ID keys translations and VO files. Yarn Spinner 3 adds storylet features (node groups with `when:` conditions, saliency strategies), line groups, `<<once>>`, `<<detour>>`, enums and smart variables (**unverified** exact syntax for each; check the YS3 docs).

Unity side: a `DialogueRunner` with a Yarn Project, a variable storage, and presenters (YS3 renamed views to *presenters*, for example Line Presenter and Options Presenter; **unverified** exact names). Commands bind with attributes:

Not run — check before use.

```csharp
using UnityEngine;
using Yarn.Unity;

public class YarnBindings : MonoBehaviour
{
    // <<give_item whetstone>>  (static commands can live on any class)
    [YarnCommand("give_item")]
    public static void GiveItem(string id) => Inventory.Add(id);

    // usable in conditions: <<if has_item("star_iron")>>
    [YarnFunction("has_item")]
    public static bool HasItem(string id) => Inventory.Has(id);

    // instance command on a GameObject: <<shake_camera MainCamera 0.5>>
    [YarnCommand("shake_camera")]
    public void ShakeCamera(float amount) => Debug.Log($"shake {amount}");
}

public static class Inventory
{
    static readonly System.Collections.Generic.HashSet<string> _items = new();
    public static void Add(string id) => _items.Add(id);
    public static bool Has(string id) => _items.Contains(id);
}
```

## 5. Godot-native options

### Dialogue Manager
Text files (`.dialogue`) edited in Godot's own editor tab, with titles (`~ start`), lines (`Brakka: What do you need?`), responses (`- Ask about the sword`), conditions (`if gold >= 5`), mutations (`do give_item("whetstone")`, `set gold -= 5`) that call into your autoloads directly. It ships an example balloon scene you copy and restyle.

Not run — check before use. (API names as remembered for Dialogue Manager 3.x, **unverified**.)

```text
~ smithy
Brakka: What do you need?
- Ask about the broken sword
	Brakka: Bring me star iron and I'll see.
- Buy a whetstone (5 gold) [if Game.gold >= 5]
	set Game.gold -= 5
	do Game.give_item("whetstone")
	Brakka: Keep it sharp.
- Leave
=> END
```

Not run — check before use.

```gdscript
# npc.gd — talk on interact
extends Area2D
const DIALOGUE := preload("res://dialogue/smithy.dialogue")

func interact() -> void:
	DialogueManager.show_dialogue_balloon(DIALOGUE, "smithy")
	await DialogueManager.dialogue_ended
	Game.save()
```

### Dialogic 2
Visual timelines of events (Text, Choice, Condition, Set Variable, Signal, Jump/Label, Character Join/Leave), character resources with portraits, and layout "styles". Start with `Dialogic.start("timeline_name")`; listen to `Dialogic.timeline_ended` and `Dialogic.signal_event` (emitted by Signal events); read variables as `Dialogic.VAR.gold`. It is still alpha (2.0 Alpha 20 needs Godot 4.5+, 4.6 recommended), so pin the version and expect API changes between releases.

Not run — check before use.

```gdscript
# quest_npc.gd — Dialogic 2 (alpha) wiring
extends Node

func _ready() -> void:
	Dialogic.signal_event.connect(_on_dialogic_signal)

func talk() -> void:
	Dialogic.VAR.gold = Game.gold            # push state in (variable created in Dialogic settings)
	Dialogic.start("smithy")
	await Dialogic.timeline_ended
	Game.gold = int(Dialogic.VAR.gold)       # pull state back

func _on_dialogic_signal(arg) -> void:
	if arg is String and arg.begins_with("give:"):
		Game.give_item(arg.substr(5))
```

## 6. Dialogue state, game state and saves

- **One owner per fact.** Gold lives in the game; dialogue reads it through a function or a synced variable. Quest flags can live in the dialogue VM (Ink/Yarn are good at it) or in your quest system, but not both.
- Sync points: push game values into the VM before a conversation; pull or observe changes after. Ink `ObserveVariable` and Yarn variable storage hooks make this event-based.
- **Save** the dialogue state with the rest of the save: Ink `story.state.ToJson()`; Yarn variable storage contents (and visited nodes); Dialogic `Dialogic.Save.save()` (slot-based, **unverified** API); Dialogue Manager keeps state in your own autoloads, so it saves with them.
- **Version your story**: if you rename knots or variables after release, old saves break. Treat knot names and variable names as a public API; migrate saves like any other schema ([[Save Systems and Settings Menus]]).
- **Testing**: write a headless test that walks every branch (Ink: iterate choices recursively with a depth limit) to catch dead ends and missing externals ([[Game Testing and QA]]).

## 7. Localisation

1. **Stable line IDs** on every line and option from the first draft (Yarn `#line:` tags; Ink: add an `#id:` tag per line or generate IDs with a script; Dialogue Manager and Dialogic generate translation keys).
2. Export to **CSV or PO** for translators, with columns: ID, speaker, source text, context/comment, max length, translation.
3. Never concatenate translated fragments ("You found " + item); use full sentences with placeholders (`"You found {item}."`) and let translators move them.
4. Plan for **30–40% text expansion** (German, French) and different line breaks; CJK needs fonts with glyph coverage (Noto) ([[Fonts & Typography]]).
5. Plurals and gender: use the engine's plural forms (Godot `tr_n()`, Unity Localization Smart Strings).
6. VO files named by line ID (`smith_intro.ogg`), so recording and code match automatically ([[Audio in Games]]).
7. Godot: `TranslationServer` with CSV/PO imports, `tr("KEY")`; Unity: Localization package (String Tables); Yarn has Unity Localization integration and its own CSV string tables.

## 8. Dialogue UI essentials

- **Typewriter** reveal with a "press to complete line, press again to advance" pattern; text speed setting including *instant*.
- **Skip read text** / fast-forward (hold a button), **auto-advance** mode, and a **history/backlog** panel.
- Speaker name and colour, portrait or bust, emotion from tags.
- Choice list that works with controller focus; show which options are new or already chosen (grey out read ones).
- Readability: large text (at least 24 px at 1080p), high-contrast backing panel with opacity setting ([[Accessibility Checklist]]).
- Pause gameplay or make the world wait; barks should never block input.

Not run — check before use.

```gdscript
# typewriter_label.gd — RichTextLabel that reveals text at a configurable speed
extends RichTextLabel
signal finished

@export var chars_per_second := 45.0          # from settings; 0 = instant
var _running := false

func show_line(bbcode: String) -> void:
	text = bbcode
	visible_characters = 0
	_running = true
	if chars_per_second <= 0.0:
		complete()

func _process(delta: float) -> void:
	if not _running: return
	visible_characters = mini(visible_characters + maxi(1, int(chars_per_second * delta)), get_total_character_count())
	# tiny pause on punctuation for rhythm
	var shown := get_parsed_text().substr(0, visible_characters)
	if shown.ends_with(".") or shown.ends_with("?") or shown.ends_with("!"):
		set_process(false)
		await get_tree().create_timer(0.12).timeout
		set_process(true)
	if visible_characters >= get_total_character_count():
		complete()

func complete() -> void:
	visible_characters = -1          # -1 shows everything
	_running = false
	finished.emit()

func is_running() -> bool:
	return _running

# In the dialogue box: on "ui_accept", if label.is_running(): label.complete() else: advance()
```

(Frame-based increments make speed depend slightly on frame rate at low FPS; accumulate a float if exact speed matters.)

## Decision guide

| If | Then |
|---|---|
| Godot, normal amount of dialogue, you code | Dialogue Manager |
| Godot, writer who won't touch code | Dialogic 2 (pin the version) |
| Text-heavy narrative game, choices everywhere | Ink (Unity, or Godot .NET with GodotInk) |
| Unity, character dialogue, localisation and VO | Yarn Spinner 3 |
| Prototype the story before engine work | Twine or Inky, then port |
| Only barks and signs | A JSON/CSV table + your own tiny system |
| Big team with designers and a database | articy:draft |

## Worked example

**Goal:** Orb Rush ([[Build a Small Game Start to Finish in Godot]]) has no conversations, which is exactly the "only barks and signs" row of the decision guide. Add an **announcer** that teaches new players and reacts to play ("Combo x5!", "Close call!", "New best!") using a small **storylet bark system**: a CSV string table with line IDs, conditions, priorities and cooldowns, read counts saved with progress, and translation through `tr()`. No plugin needed; if the game later grows a story mode, the same line IDs move into Dialogue Manager or Yarn.

### 1. The bark table (`res://dialogue/barks.csv`, imported as a translation)

Godot imports a CSV with a `keys` column and one column per locale as a `Translation`. Keep the *logic* columns in a separate data file so translators only see text.

Not run — check before use (CSV data, not code).

```text
keys,en,de
BARK_TUT_MOVE,"Move with WASD or the left stick.","Bewege dich mit WASD oder dem linken Stick."
BARK_TUT_ORBS,"Grab the glowing orbs!","Schnapp dir die leuchtenden Kugeln!"
BARK_TUT_COMBO,"Chain orbs quickly for a combo.","Sammle schnell hintereinander für eine Kombo."
BARK_COMBO_5,"Combo x{n}!","Kombo x{n}!"
BARK_CLOSE_CALL,"Close call!","Knapp!"
BARK_NEW_BEST,"New best: {score}!","Neuer Rekord: {score}!"
BARK_SWARM,"They're everywhere!","Sie sind überall!"
```

Not run — check before use (JSON data, not code).

```json
[
  {"id": "BARK_TUT_MOVE",   "event": "run_start",  "when": "runs < 1",                 "priority": 9, "once": true},
  {"id": "BARK_TUT_ORBS",   "event": "time_5s",    "when": "runs < 1 and orbs == 0",   "priority": 9, "once": true},
  {"id": "BARK_TUT_COMBO",  "event": "orb",        "when": "runs < 3 and combo == 2",  "priority": 7, "once": true},
  {"id": "BARK_COMBO_5",    "event": "orb",        "when": "combo % 5 == 0",           "priority": 5, "cooldown": 6},
  {"id": "BARK_CLOSE_CALL", "event": "near_miss",  "when": "true",                     "priority": 3, "cooldown": 10},
  {"id": "BARK_SWARM",      "event": "time_tick",  "when": "enemies >= 40",            "priority": 2, "cooldown": 30},
  {"id": "BARK_NEW_BEST",   "event": "game_over",  "when": "new_best",                 "priority": 10}
]
```

### 2. The bark director

Conditions use Godot's `Expression` class with a whitelist of named inputs, so the table stays data and writers can add lines without code. Only these input names exist; anything else fails to parse and is reported at load time.

Not run — check before use.

```gdscript
# scripts/autoload/barks.gd  -> "Barks"
extends Node
signal show_bark(text: String, priority: int)
const INPUTS := ["runs", "orbs", "combo", "enemies", "new_best", "survived"]
var _rules: Array[Dictionary] = []
var _cooldown_until := {}            # id -> Game.survived time
var _seen: Dictionary = {}           # id -> times shown (saved in Progress)
var _busy_until := 0.0               # one bark on screen at a time

func _ready() -> void:
	var f := FileAccess.open("res://dialogue/bark_rules.json", FileAccess.READ)
	for r in JSON.parse_string(f.get_as_text()):
		var e := Expression.new()
		if e.parse(String(r.when), PackedStringArray(INPUTS)) != OK:
			push_error("bark %s: bad condition '%s': %s" % [r.id, r.when, e.get_error_text()]); continue
		r["expr"] = e
		_rules.append(r)
	_seen = Progress.data.get("barks_seen", {})
	Events.orb_collected.connect(func(_p, _pts, _c): fire("orb"))
	Events.state_changed.connect(func(s): if s == Game.State.PLAYING: fire("run_start"))

func fire(event: String, extra := {}) -> void:
	var now := Game.survived
	if event != "game_over" and now < _busy_until: return
	var inputs := [Progress.data.stats.runs, Game.orbs_this_run, Game.combo,
		get_tree().get_node_count_in_group("enemies"), extra.get("new_best", false), now]
	var best: Dictionary = {}
	for r in _rules:
		if r.event != event: continue
		if r.get("once", false) and int(_seen.get(r.id, 0)) > 0: continue
		if now < float(_cooldown_until.get(r.id, -1.0)): continue
		var ok = r.expr.execute(inputs, null, false)
		if r.expr.has_execute_failed() or not ok: continue
		if best.is_empty() or int(r.priority) > int(best.priority): best = r
	if best.is_empty(): return
	_seen[best.id] = int(_seen.get(best.id, 0)) + 1
	_cooldown_until[best.id] = now + float(best.get("cooldown", 0.0))
	_busy_until = now + 2.0
	Progress.data["barks_seen"] = _seen          # saved with the next Progress.save()
	var text := tr(best.id).format({"n": Game.combo, "score": Game.score})
	show_bark.emit(text, int(best.priority))
```

`Game.orbs_this_run` is a counter to add in `game.gd` (reset in `start_run()`, incremented in `_on_orb`). Fire the timed events from `game.gd`'s `_process`: `time_5s` once when `survived` crosses 5 s, `time_tick` once per second. Fire `near_miss` from the player when an enemy passes within 20 px without touching (an `Area2D` ring of radius 32 around the player that tracks enemies entering and leaving while alive), and `game_over` from `_on_died` with `{"new_best": score > previous_best}`.

### 3. The bark label (typewriter from section 8)

Not run — check before use.

```gdscript
# scripts/ui/bark_label.gd  (on the HUD: the TypewriterLabel from section 8, centred near the top)
extends RichTextLabel

func _ready() -> void:
	Barks.show_bark.connect(_on_bark)
	visible = false

func _on_bark(text: String, _priority: int) -> void:
	visible = true
	call("show_text", text)                   # TypewriterLabel API; speed from the text-speed setting
	modulate.a = 1.0
	var tw := create_tween()
	tw.tween_interval(1.6)
	tw.tween_property(self, "modulate:a", 0.0, 0.3)
	tw.tween_callback(func(): visible = false)
```

Barks never pause the game and never take focus, so they can't block input (section 8). Add a "Coach hints: on/off" setting; tutorial barks are skipped automatically once `runs >= 1`, so returning players never see them.

### Why this structure scales
- **Line IDs from day one** (`BARK_*`) are the translation keys and future VO file names (`bark_combo_5.ogg`), as section 7 recommends.
- **Read counts** (`barks_seen`) live in the save, so "once" lines stay once across sessions, like Ink's read counts.
- **Priority + cooldown + one-at-a-time** is the storylet pattern from section 2 in miniature: many small lines competing on conditions, not a tree.
- The `Expression` whitelist keeps writer-authored conditions safe: they can read six numbers and nothing else (no method calls on game objects, because the base instance is `null`).

**Check it works:** delete `progress.json` and start a run: the move hint appears at once and the orb hint at 5 s if you haven't collected one. Start a second run: neither appears again. Chain 5 orbs: "Combo x5!", then nothing for 6 s even at combo 10. Switch the locale to German (`TranslationServer.set_locale("de")`) and the same events show German text with the numbers filled in.


## What great looks like (narrative and dialogue quality bar)

| Area | Bar |
|---|---|
| Line length | 1–3 lines on screen, roughly ≤ 150–180 characters per box; longer thoughts split at sentence ends |
| Reading speed | Typewriter default 40–60 characters/s with an *Instant* option; auto-advance waits about 0.5 s + 0.05 s per character (min ~1.5 s) |
| Choices | 2–4 options, each ≤ ~60 characters, written so the player can predict the *intent* (no "surprise, that option punched him") |
| Control | Press once completes the line, press again advances; hold to fast-forward read lines; backlog available |
| Subtitles | On by default, speaker name shown, size and background opacity adjustable ([[Accessibility Checklist]]) |
| Consistency | One voice per character (a short style sheet: vocabulary, sentence length, quirks) checked in review |
| State | Every flag read by dialogue has exactly one owner; no branch references a flag that nothing sets (automated walk test) |
| Localisation | Every line has a stable ID; no string concatenation; pseudo-localised build passes without clipping |
| Pacing | Players can leave optional conversations; the critical path reads in under ~2 minutes between gameplay beats for action games |

## A complete data-driven quest system (Godot 4.7, GDScript)

Most games with dialogue also need quests. Keep quest *definitions* as Resources (designer-editable) and quest *progress* as plain data in your save ([[Save Systems and Settings Menus]]). Dialogue tools read and change quests through the tracker's functions.

Not run — check before use.

```gdscript
# quest_def.gd
class_name QuestDef
extends Resource

@export var id: StringName
@export var title_key: String          # translation key, e.g. "QUEST_LOST_CAT_TITLE"
@export var steps: Array[QuestStepDef] = []
@export var reward_gold := 0
@export var prerequisites: Array[StringName] = []
```

```gdscript
# quest_step_def.gd
class_name QuestStepDef
extends Resource

@export var description_key: String    # "QUEST_LOST_CAT_STEP1"
@export var event: StringName          # what advances it, e.g. &"talked_to", &"collected", &"entered_area"
@export var target: StringName         # e.g. &"npc_mira", &"item_cat_toy", &"area_docks"
@export var count := 1
```

```gdscript
# quest_tracker.gd - autoload "Quests"
extends Node

signal quest_started(id: StringName)
signal quest_step_advanced(id: StringName, step: int)
signal quest_completed(id: StringName)

const DEF_DIR := "res://data/quests/"
var defs: Dictionary = {}              # id -> QuestDef
# Progress is plain data for the save: id -> {"step": int, "count": int, "done": bool}
var progress: Dictionary = {}

func _ready() -> void:
	for file in DirAccess.get_files_at(DEF_DIR):
		var path := DEF_DIR + file.trim_suffix(".remap")   # exported builds list .remap files
		if path.ends_with(".tres"):
			var d := load(path) as QuestDef
			if d: defs[d.id] = d

func can_start(id: StringName) -> bool:
	if not defs.has(id) or progress.has(id):
		return false
	for pre in (defs[id] as QuestDef).prerequisites:
		if not is_done(pre):
			return false
	return true

func start(id: StringName) -> void:
	if not can_start(id):
		return
	progress[id] = {"step": 0, "count": 0, "done": false}
	quest_started.emit(id)

func is_active(id: StringName) -> bool:
	return progress.has(id) and not progress[id].done

func is_done(id: StringName) -> bool:
	return progress.has(id) and progress[id].done

func current_step(id: StringName) -> int:
	return progress[id].step if progress.has(id) else -1

## Call from gameplay: Quests.report(&"collected", &"item_cat_toy")
func report(event: StringName, target: StringName, amount: int = 1) -> void:
	for id in progress.keys():
		var p: Dictionary = progress[id]
		if p.done:
			continue
		var def: QuestDef = defs[id]
		var step: QuestStepDef = def.steps[p.step]
		if step.event != event or step.target != target:
			continue
		p.count += amount
		if p.count >= step.count:
			p.step += 1
			p.count = 0
			if p.step >= def.steps.size():
				p.done = true
				quest_completed.emit(id)
			else:
				quest_step_advanced.emit(id, p.step)

# --- save integration ---
func to_save() -> Dictionary:
	var out := {}
	for id in progress: out[String(id)] = progress[id].duplicate()
	return out

func from_save(data: Dictionary) -> void:
	progress.clear()
	for key in data:
		var id := StringName(key)
		if not defs.has(id):
			continue                    # quest removed in an update: drop it
		var p: Dictionary = data[key]
		# clamp in case steps were removed in an update
		p.step = mini(int(p.get("step", 0)), (defs[id] as QuestDef).steps.size())
		p.done = bool(p.get("done", false)) or p.step >= (defs[id] as QuestDef).steps.size()
		progress[id] = p
```

**Hooking it to dialogue:** in Dialogue Manager, mark `Quests` as a state autoload and call it directly in `.dialogue` files (`if Quests.is_active("lost_cat")` / `do Quests.report("talked_to", "npc_mira")`); in Dialogic, call it from a Signal event handler; in Ink or Yarn, bind an external function (`start_quest`, `quest_step`) to these methods. The quest log UI listens to the three signals and reads `title_key`/`description_key` through `tr()`.

**Edge cases:** `DirAccess.get_files_at` on `res://` in exported builds returns `.remap`/`.import` names, which the `trim_suffix` handles for `.tres` (behaviour **unverified** across all 4.x versions; a hard-coded list of quest paths in a manifest Resource is the safest option); never store `QuestDef` objects in the save, only IDs.

## Yarn Spinner 3 in Unity: commands and functions

Yarn lets C# expose actions (`<<give_item cat_toy>>`) and queries (`{has_item("cat_toy")}`) to writers.

Not run — check before use (Yarn Spinner 3.x for Unity; attribute names as documented for v2/v3, check the current docs).

```csharp
using UnityEngine;
using Yarn.Unity;

public class QuestYarnBindings : MonoBehaviour
{
    [YarnCommand("start_quest")]              // <<start_quest lost_cat>>
    public static void StartQuest(string id) => QuestService.Start(id);

    [YarnCommand("report")]                   // <<report talked_to npc_mira>>
    public static void Report(string evt, string target) => QuestService.Report(evt, target, 1);

    [YarnFunction("quest_done")]              // <<if quest_done("lost_cat")>>
    public static bool QuestDone(string id) => QuestService.IsDone(id);
}
```

Start a conversation with `dialogueRunner.StartDialogue("Mira_Start")`; listen to `onDialogueComplete` to give control back to the player. Keep commands *small and idempotent* (running `start_quest` twice must be harmless) because writers will re-use them.

## Second worked example: an Ink story in a Discord bot

**Goal:** a choose-your-own-adventure mini-story played inside a Discord server, one scene per message with buttons for choices, using the same Ink file a game would. This shows Ink's runtime outside a game engine and fits community events ("Halloween story night"). Discord build guidance: [[Discord Bots Build Guide]], [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Template - Discord Bot]].

Not run — check before use (Node.js 20+, discord.js 14, `inkjs` 2.x; compile the `.ink` file to JSON with inklecate or Inky first).

```typescript
// story.ts
import { Story } from "inkjs";
import fs from "node:fs";
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChatInputCommandInteraction, ButtonInteraction, MessageFlags,
} from "discord.js";

const storyJson = fs.readFileSync("./story.json", "utf8");
const sessions = new Map<string, string>();          // userId -> saved Ink state JSON (use a DB in production)

function render(story: Story) {
  let text = "";
  while (story.canContinue) text += story.Continue();
  const choices = story.currentChoices.slice(0, 5);  // Discord: max 5 buttons per row
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    choices.map((c, i) =>
      new ButtonBuilder().setCustomId(`ink:${i}`).setLabel(c.text.slice(0, 80)).setStyle(ButtonStyle.Primary)),
  );
  return { content: text.slice(0, 2000) || "…", components: choices.length ? [row] : [] };
}

export async function startStory(i: ChatInputCommandInteraction) {
  const story = new Story(storyJson);
  story.variablesState["player_name"] = i.user.displayName;   // writers use {player_name}
  const msg = render(story);
  sessions.set(i.user.id, story.state.ToJson());
  await i.reply({ ...msg, flags: MessageFlags.Ephemeral });   // each player gets a private run
}

export async function choose(i: ButtonInteraction) {
  const saved = sessions.get(i.user.id);
  if (!saved) return i.reply({ content: "Start with /story", flags: MessageFlags.Ephemeral });
  const story = new Story(storyJson);
  story.state.LoadJson(saved);
  const index = Number(i.customId.split(":")[1]);
  if (!(index >= 0 && index < story.currentChoices.length)) return i.deferUpdate();  // stale button
  story.ChooseChoiceIndex(index);
  const msg = render(story);
  sessions.set(i.user.id, story.state.ToJson());
  await i.update(msg);
}
```

**Edge cases:** Discord interactions must be acknowledged within 3 seconds (render is fast, but defer if you add a database call); button custom IDs must be validated (users can click old messages); message content is capped at 2,000 characters, so keep knots short; persist state in a database keyed by user, not memory, so restarts don't lose runs ([[Discord Bot Architecture and Scaling]]). **Check it works:** play to two different endings; restart the bot mid-story and continue from the saved state (once persisted to a DB); click an old message's button and get a harmless response.

## Common AI mistakes with dialogue systems

| Mistake | Fix |
|---|---|
| Hard-codes dialogue strings in scripts | Text files (Ink/Yarn/.dialogue) or string tables with line IDs |
| Builds a custom node-graph editor for a small game | Use Dialogue Manager, Ink or Yarn; custom only for barks |
| Duplicates quest flags in dialogue variables and in game code | One owner; sync at conversation start/end |
| Concatenates translated fragments ("You found " + n + " " + item) | Full sentences with placeholders and plural rules |
| Typewriter effect that can't be skipped | Complete-then-advance input pattern, instant speed option |
| Choices that block a controller (mouse-only buttons) | Focusable choice buttons with default focus |
| Saves the whole dialogue node tree | Save the VM state JSON (Ink/Yarn) or current node ID + variables |
| LLM-generated runtime dialogue without moderation or disclosure | Reviewed, line-ID'd text; if runtime AI is used, guardrails and Steam's live-generation disclosure ([[Publishing Indie Games]]) |
| Quest steps keyed by array index only | Stable step IDs or clamp-on-load migration (section above) |

## Pitfalls
- **Writing your own scripting language**: months of work you don't need.
- **Strings in code**: impossible to translate or edit; put all text in the dialogue tool or string tables.
- **No line IDs until late**: retro-fitting IDs breaks VO and translations.
- **Duplicated state** (gold in game and in dialogue, drifting apart).
- **Branch explosion**: every consequential choice doubles writing; bottleneck often.
- **Renaming knots/nodes after launch** breaks saves.
- **Dialogue that can't be skipped** or re-read: top complaint in reviews.
- **Alpha plugins without a pinned version**: an update breaks your timelines.
- **Ink in Godot GDScript-only projects**: you need .NET (or an unmaintained port).

## Checklist
- [ ] Tool chosen and version pinned; plugin committed to the repo.
- [ ] Every line has a stable ID.
- [ ] Commands/externals documented in one place for writers.
- [ ] Dialogue state saved and loaded with the main save.
- [ ] Branch-walk test passes (no dead ends, no missing externals).
- [ ] Text speed, skip, auto and history in the UI.
- [ ] Export to CSV/PO works; a pseudo-localised build (longer, accented text) looks fine.

## FAQ

**Do I need a dialogue tool for a game with almost no story?** No. A CSV string table with line IDs plus a tiny rule system (worked example) covers barks, hints and signs; adopt Dialogue Manager, Ink or Yarn when you have real conversations.

**Dialogue Manager or Dialogic for Godot?** Dialogue Manager if you code and want text files that diff well; Dialogic 2 if a non-programmer writer needs a visual editor and you can live with alpha API changes (section 5).

**Can I use Ink in a GDScript-only Godot project?** Not well: GodotInk needs the .NET build of Godot, which also rules out web export. Choose Dialogue Manager instead, or move to Unity for Ink (section 3).

**How do I stop branching from exploding?** Branch-and-bottleneck, hubs and storylets; make most choices expressive and only a few consequential (section 2).

**Where should quest flags live?** In one place only: either the dialogue VM (Ink/Yarn variables) or your quest system, synced at conversation start and end (section 6).

**How do I prepare for translation?** Stable line IDs on every line from the first draft, full sentences with placeholders, CSV/PO export, and a pseudo-localised build to catch clipping (section 7).

**Can an LLM write my NPC dialogue at runtime?** Possible, but it brings latency, cost, moderation and age-rating questions, and Steam's AI content disclosure. For an indie game, use AI (if at all) as a drafting aid and ship reviewed, line-ID'd text ([[Publishing Indie Games]]).

**How do I test every branch?** A headless script that walks all choices to a depth limit and reports dead ends and missing externals, run in CI ([[Game Testing and QA]]).

**How fast should a typewriter effect be?** 40–60 characters per second by default, with slower/faster options and *Instant*. Punctuation pauses (100–250 ms after `.`, `?`, `!`) add rhythm.

**Where should quest definitions live?** As data (Godot Resources, Unity ScriptableObjects, JSON) with stable IDs; progress lives in the save as plain data (quest system section).

**Can the same Ink story run in a game and outside it?** Yes. Ink compiles to JSON and has runtimes for C# and JavaScript (inkjs), which is how the Discord example reuses it.

## Unverified / changes fast
- Yarn Spinner 3.3 release status and the GDScript (Godot) version's beta/stable status; Yarn presenter class names; paid add-on list.
- Dialogic 2 beta/stable timeline and current API (`Dialogic.VAR`, `Dialogic.Save`).
- Dialogue Manager current major version and API names.
- GodotInk and inkgd maintenance status; Godot C# web export status.
- Titles listed as "shipped in" for Dialogue Manager/Dialogic; articy pricing tiers.

- Yarn Spinner 3 attribute names (`YarnCommand`, `YarnFunction`) and `onDialogueComplete` event name in the current Unity package.
- `DirAccess.get_files_at` returning `.remap` names in exported Godot 4.7 builds.
- inkjs 2.x API names (`state.ToJson`, `LoadJson`, `ChooseChoiceIndex`) — check the inkjs README.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — GDQuest Open RPG (Godot) for dialogue and quest wiring in a complete small RPG.
- [[Reading List - Books for App and Game Developers]] — "The Art of Game Design" (Schell) chapters on story and interest curves.
- [[Talks, Courses and Channels Worth Your Time]] — GDC design talks listed there, including narrative postmortems where available.
- Ink documentation ("Writing with Ink") — https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md
- Yarn Spinner 3 docs — https://docs.yarnspinner.dev/
- Dialogue Manager (Godot) — https://github.com/nathanhoad/godot_dialogue_manager
- Dialogic 2 releases — https://github.com/dialogic-godot/dialogic/releases
- Godot `Expression` class (safe condition evaluation) — https://docs.godotengine.org/en/stable/classes/class_expression.html

- inkjs (JavaScript runtime for Ink) — https://github.com/y-lohse/inkjs
- [[Discord Bots Build Guide]] — the platform for the second worked example.

## Sources
- https://yarnspinner.dev/blog/yarn-spinner-in-2026/ and https://docs.yarnspinner.dev/readme/ys3 (YS3 release 2025-05-16, 2026 roadmap; checked 2026-11 via search)
- https://www.yarnspinner.dev/blog/monthly_jun_26 (Godot GDScript version progress toward beta; checked 2026-11 via search)
- https://github.com/dialogic-godot/dialogic/releases (Dialogic 2.0 Alpha 20, Godot 4.5+ required, 4.6 recommended; checked 2026-11 via search)
- https://www.inklestudios.com/ink/ and https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md (Ink syntax and runtime API; from memory, **unverified** current text)
- https://github.com/nathanhoad/godot_dialogue_manager (Dialogue Manager; from memory, **unverified**)
- https://github.com/paulloz/godot-ink (GodotInk; from memory, **unverified**)

- Yarn Spinner docs, Creating Commands and Functions — https://docs.yarnspinner.dev (structure from documentation knowledge; not re-fetched 2026-12-01)
- Discord developer docs, interaction response time limits and message limits — https://discord.com/developers/docs/interactions/receiving-and-responding

## Related
- [[Game Localisation Pipeline in Godot, Unity and Unreal]] — string keys, plurals, fonts, pseudo-loc and LQA per engine
- [[Game UI Implementation in Engines]] · [[Localisation for Desktop Apps]] · [[Fonts & Typography]]
- [[Save Systems and Settings Menus]] · [[Game Testing and QA]] · [[Audio in Games]]
- [[Core Loops, Progression and Rewards]] · [[Accessibility Checklist]] · [[State Machines for Apps and Games]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Game Engines & Gamedev MOC]]
