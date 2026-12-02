class_name SaveStore
extends Node
## Versioned JSON save in user://. Writes to a temp file then renames, so a crash mid-write
## can't leave a half-written save. Autoload name: SaveManager (class_name must differ).

signal saved

const SAVE_VERSION: int = 1

var save_path: String = "user://save.json"
var data: Dictionary = {}


func _ready() -> void:
	load_game()


static func default_data() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"high_score": 0,
		"rounds_played": 0,
	}


func load_game() -> void:
	if not FileAccess.file_exists(save_path):
		data = default_data()
		return
	var text: String = FileAccess.get_file_as_string(save_path)
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("Save file unreadable, starting fresh (old file kept as .bad)")
		DirAccess.rename_absolute(_abs(save_path), _abs(save_path + ".bad"))
		data = default_data()
		return
	data = _migrate(parsed as Dictionary)


func save_game() -> bool:
	data["version"] = SAVE_VERSION
	var tmp_path: String = save_path + ".tmp"
	var file: FileAccess = FileAccess.open(tmp_path, FileAccess.WRITE)
	if file == null:
		push_error("Save failed: %s" % error_string(FileAccess.get_open_error()))
		return false
	file.store_string(JSON.stringify(data, "\t"))
	file.close()
	if FileAccess.file_exists(save_path):
		DirAccess.remove_absolute(_abs(save_path))
	var err: Error = DirAccess.rename_absolute(_abs(tmp_path), _abs(save_path))
	if err != OK:
		push_error("Save rename failed: %s" % error_string(err))
		return false
	saved.emit()
	return true


func get_high_score() -> int:
	return int(data.get("high_score", 0)) # JSON numbers load as float


func record_round(score: int) -> bool:
	var is_new: bool = ScoreRules.is_new_high(score, get_high_score())
	if is_new:
		data["high_score"] = score
	data["rounds_played"] = int(data.get("rounds_played", 0)) + 1
	save_game()
	return is_new


## Fill missing keys and step old versions forward. Never edit a shipped step.
func _migrate(loaded: Dictionary) -> Dictionary:
	var result: Dictionary = default_data()
	result.merge(loaded, true)
	var version: int = int(result.get("version", 1))
	while version < SAVE_VERSION:
		version += 1
		match version:
			# 2:
			# 	result["coins"] = 0
			_:
				pass
	result["version"] = SAVE_VERSION
	return result


func _abs(path: String) -> String:
	return ProjectSettings.globalize_path(path)
