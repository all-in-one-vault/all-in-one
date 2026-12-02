class_name Coin
extends Area2D

@export var radius: float = 10.0
@export var pickup_sound: AudioStream # optional; leave empty until you add audio

var _collected: bool = false


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	scale = Vector2.ZERO
	create_tween().tween_property(self, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_BACK)


func _draw() -> void:
	draw_circle(Vector2.ZERO, radius, Color(1.0, 0.78, 0.16))
	draw_circle(Vector2.ZERO, radius * 0.6, Color(1.0, 0.86, 0.42))


func _on_body_entered(body: Node2D) -> void:
	if _collected or not body is Player:
		return
	_collected = true
	set_deferred("monitoring", false)
	GameState.collect_coin()
	Audio.play_sfx(pickup_sound)
	queue_free()
