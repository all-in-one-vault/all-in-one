extends Node
## Registers input actions in code (keyboard + gamepad) and supports key rebinding.
## Actions already defined in Project Settings → Input Map are left alone.

const DEADZONE: float = 0.2

const DEFAULT_KEYS: Dictionary = {
	&"move_left": [KEY_A, KEY_LEFT],
	&"move_right": [KEY_D, KEY_RIGHT],
	&"move_up": [KEY_W, KEY_UP],
	&"move_down": [KEY_S, KEY_DOWN],
	&"pause": [KEY_ESCAPE],
}

const DEFAULT_AXES: Dictionary = {
	&"move_left": [JOY_AXIS_LEFT_X, -1.0],
	&"move_right": [JOY_AXIS_LEFT_X, 1.0],
	&"move_up": [JOY_AXIS_LEFT_Y, -1.0],
	&"move_down": [JOY_AXIS_LEFT_Y, 1.0],
}

const DEFAULT_BUTTONS: Dictionary = {
	&"pause": JOY_BUTTON_START,
}


func _ready() -> void:
	for action: StringName in DEFAULT_KEYS:
		if InputMap.has_action(action):
			continue
		InputMap.add_action(action, DEADZONE)
		for keycode: int in DEFAULT_KEYS[action]:
			InputMap.action_add_event(action, _key_event(keycode))
		if DEFAULT_AXES.has(action):
			var axis_def: Array = DEFAULT_AXES[action]
			var motion := InputEventJoypadMotion.new()
			motion.axis = axis_def[0] as JoyAxis
			motion.axis_value = axis_def[1] as float
			InputMap.action_add_event(action, motion)
		if DEFAULT_BUTTONS.has(action):
			var button := InputEventJoypadButton.new()
			button.button_index = DEFAULT_BUTTONS[action] as JoyButton
			InputMap.action_add_event(action, button)


## Replaces the keyboard bindings of an action with one physical key.
func rebind_key(action: StringName, physical_keycode: int) -> void:
	if not InputMap.has_action(action):
		push_warning("Unknown action %s" % action)
		return
	for event: InputEvent in InputMap.action_get_events(action):
		if event is InputEventKey:
			InputMap.action_erase_event(action, event)
	InputMap.action_add_event(action, _key_event(physical_keycode))


## Current first keyboard binding, for showing in a settings menu.
func key_label(action: StringName) -> String:
	for event: InputEvent in InputMap.action_get_events(action):
		var key_event := event as InputEventKey
		if key_event != null:
			return OS.get_keycode_string(DisplayServer.keyboard_get_keycode_from_physical(key_event.physical_keycode))
	return "-"


func _key_event(physical_keycode: int) -> InputEventKey:
	var event := InputEventKey.new()
	event.physical_keycode = physical_keycode as Key
	return event
