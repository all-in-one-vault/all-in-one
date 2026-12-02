extends GutTest


func test_first_coin_starts_combo_at_one() -> void:
	assert_eq(ScoreRules.next_combo(0, 1_000_000), 1)


func test_quick_collect_raises_combo() -> void:
	assert_eq(ScoreRules.next_combo(2, ScoreRules.COMBO_WINDOW_MS - 1), 3)


func test_combo_caps() -> void:
	assert_eq(ScoreRules.next_combo(ScoreRules.MAX_COMBO, 10), ScoreRules.MAX_COMBO)


func test_slow_collect_resets_combo() -> void:
	assert_eq(ScoreRules.next_combo(4, ScoreRules.COMBO_WINDOW_MS + 1), 1)


func test_coin_value_scales_with_combo() -> void:
	assert_eq(ScoreRules.coin_value(1), 10)
	assert_eq(ScoreRules.coin_value(3), 30)
	assert_eq(ScoreRules.coin_value(99), 10 * ScoreRules.MAX_COMBO)


func test_new_high_needs_strictly_greater() -> void:
	assert_true(ScoreRules.is_new_high(11, 10))
	assert_false(ScoreRules.is_new_high(10, 10))
