extends Node2D
## One round: spawn coins for ROUND_SECONDS, then report the score.

const COIN_SCENE: PackedScene = preload("res://scenes/game/coin.tscn")
const ROUND_SECONDS: float = 30.0
const MAX_COINS: int = 6
const START_COINS: int = 3
const EDGE_MARGIN: float = 48.0

@onready var _coins: Node2D = $Coins
@onready var _spawn_timer: Timer = $SpawnTimer
@onready var _round_timer: Timer = $RoundTimer
@onready var _hud: Hud = $HUD


func _ready() -> void:
	_spawn_timer.timeout.connect(_spawn_coin)
	_round_timer.timeout.connect(_on_round_timeout)
	GameState.start_round()
	for i: int in START_COINS:
		_spawn_coin()
	_spawn_timer.start()
	_round_timer.start(ROUND_SECONDS)


func _process(_delta: float) -> void:
	_hud.set_time_left(_round_timer.time_left)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause"):
		get_viewport().set_input_as_handled()
		Events.menu_requested.emit()


func _spawn_coin() -> void:
	if _coins.get_child_count() >= MAX_COINS:
		return
	var coin: Coin = COIN_SCENE.instantiate() as Coin
	var size: Vector2 = get_viewport_rect().size
	coin.position = Vector2(
		randf_range(EDGE_MARGIN, size.x - EDGE_MARGIN),
		randf_range(EDGE_MARGIN + 48.0, size.y - EDGE_MARGIN) # keep clear of the HUD row
	)
	_coins.add_child(coin)


func _on_round_timeout() -> void:
	_spawn_timer.stop()
	GameState.finish_round()
	Events.round_finished.emit(GameState.score)
