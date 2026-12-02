class_name Player
extends CharacterBody2D
## Top-down mover. motion_mode = floating in the scene.

@export var speed: float = 340.0
@export var radius: float = 16.0


func _physics_process(_delta: float) -> void:
	var direction: Vector2 = Input.get_vector(&"move_left", &"move_right", &"move_up", &"move_down")
	velocity = direction * speed
	move_and_slide()
	var bounds: Vector2 = get_viewport_rect().size
	position = position.clamp(Vector2(radius, radius), bounds - Vector2(radius, radius))


func _draw() -> void:
	draw_circle(Vector2.ZERO, radius, Color(0.35, 0.75, 1.0))
