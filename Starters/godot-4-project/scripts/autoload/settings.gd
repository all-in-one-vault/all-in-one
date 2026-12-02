extends Node
## Player settings in user://settings.cfg (ConfigFile). Separate from the save file on purpose.

signal changed

const PATH: String = "user://settings.cfg"

var music_volume: float = 0.8
var sfx_volume: float = 0.8
var fullscreen: bool = false
var key_bindings: Dictionary = {} # StringName action -> int physical keycode


func _ready() -> void:
	load_settings()
	apply()


func load_settings() -> void:
	var config := ConfigFile.new()
	var err: Error = config.load(PATH)
	if err != OK:
		return # first run: keep defaults
	music_volume = clampf(config.get_value("audio", "music", music_volume) as float, 0.0, 1.0)
	sfx_volume = clampf(config.get_value("audio", "sfx", sfx_volume) as float, 0.0, 1.0)
	fullscreen = config.get_value("display", "fullscreen", fullscreen) as bool
	if config.has_section("controls"):
		for action: String in config.get_section_keys("controls"):
			key_bindings[StringName(action)] = config.get_value("controls", action) as int


func save_settings() -> void:
	var config := ConfigFile.new()
	config.set_value("audio", "music", music_volume)
	config.set_value("audio", "sfx", sfx_volume)
	config.set_value("display", "fullscreen", fullscreen)
	for action: StringName in key_bindings:
		config.set_value("controls", String(action), key_bindings[action])
	var err: Error = config.save(PATH)
	if err != OK:
		push_error("Could not save settings: %s" % error_string(err))


func apply() -> void:
	Audio.set_bus_linear(&"Music", music_volume)
	Audio.set_bus_linear(&"SFX", sfx_volume)
	if not OS.has_feature("web"):
		var mode: DisplayServer.WindowMode = (
			DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen else DisplayServer.WINDOW_MODE_WINDOWED
		)
		DisplayServer.window_set_mode(mode)
	for action: StringName in key_bindings:
		Controls.rebind_key(action, key_bindings[action] as int)
	changed.emit()


func set_music_volume(value: float) -> void:
	music_volume = clampf(value, 0.0, 1.0)
	_apply_and_save()


func set_sfx_volume(value: float) -> void:
	sfx_volume = clampf(value, 0.0, 1.0)
	_apply_and_save()


func set_fullscreen(value: bool) -> void:
	fullscreen = value
	_apply_and_save()


func set_key(action: StringName, physical_keycode: int) -> void:
	key_bindings[action] = physical_keycode
	_apply_and_save()


func _apply_and_save() -> void:
	apply()
	save_settings()
