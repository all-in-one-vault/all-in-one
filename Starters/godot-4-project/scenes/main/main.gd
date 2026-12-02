extends Node
## Persistent root. Swaps one child scene at a time (menu or game).

const MENU_SCENE: PackedScene = preload("res://scenes/ui/main_menu.tscn")
const GAME_SCENE: PackedScene = preload("res://scenes/game/game.tscn")
const RESULTS_DELAY: float = 1.5

var _current: Node = null


func _ready() -> void:
	Events.play_requested.connect(_on_play_requested)
	Events.menu_requested.connect(_on_menu_requested)
	Events.round_finished.connect(_on_round_finished)
	_show(MENU_SCENE)


func _show(scene: PackedScene) -> void:
	if _current != null:
		_current.queue_free()
	_current = scene.instantiate()
	add_child(_current)


func _on_play_requested() -> void:
	_show(GAME_SCENE)


func _on_menu_requested() -> void:
	GameState.go_to_menu()
	_show(MENU_SCENE)


func _on_round_finished(_final_score: int) -> void:
	await get_tree().create_timer(RESULTS_DELAY).timeout
	if GameState.phase == GameState.Phase.FINISHED:
		_on_menu_requested()
