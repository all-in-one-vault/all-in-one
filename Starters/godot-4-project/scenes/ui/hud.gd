class_name Hud
extends CanvasLayer

@onready var _score_label: Label = %ScoreLabel
@onready var _time_label: Label = %TimeLabel


func _ready() -> void:
	GameState.score_changed.connect(_on_score_changed)
	_on_score_changed(GameState.score, GameState.combo)


func set_time_left(seconds: float) -> void:
	_time_label.text = "%d" % ceili(seconds)


func _on_score_changed(score: int, combo: int) -> void:
	_score_label.text = "Score: %d" % score if combo <= 1 else "Score: %d   x%d" % [score, combo]
