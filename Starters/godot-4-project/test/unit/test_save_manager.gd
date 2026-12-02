extends GutTest

const TEST_PATH: String = "user://test_save.json"


func _remove(path: String) -> void:
	var absolute: String = ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(path):
		DirAccess.remove_absolute(absolute)


func _make_store() -> SaveStore:
	var store := SaveStore.new()
	store.save_path = TEST_PATH # set before _ready runs load_game()
	add_child_autofree(store)
	return store


func before_each() -> void:
	_remove(TEST_PATH)
	_remove(TEST_PATH + ".bad")


func after_each() -> void:
	_remove(TEST_PATH)
	_remove(TEST_PATH + ".bad")


func test_fresh_store_has_defaults() -> void:
	var store: SaveStore = _make_store()
	assert_eq(store.get_high_score(), 0)
	assert_eq(int(store.data["version"]), SaveStore.SAVE_VERSION)


func test_round_trip_keeps_high_score() -> void:
	var first: SaveStore = _make_store()
	assert_true(first.record_round(42))
	var second: SaveStore = _make_store()
	assert_eq(second.get_high_score(), 42)
	assert_eq(int(second.data["rounds_played"]), 1)


func test_lower_score_is_not_a_high_score() -> void:
	var store: SaveStore = _make_store()
	store.record_round(50)
	assert_false(store.record_round(20))
	assert_eq(store.get_high_score(), 50)


func test_corrupt_file_falls_back_to_defaults() -> void:
	var file: FileAccess = FileAccess.open(TEST_PATH, FileAccess.WRITE)
	file.store_string("{ not json")
	file.close()
	var store: SaveStore = _make_store()
	assert_eq(store.get_high_score(), 0)
	assert_true(FileAccess.file_exists(TEST_PATH + ".bad"))
