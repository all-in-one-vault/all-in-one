class_name ScoreRules
extends RefCounted
## Pure scoring rules. No nodes, no autoloads: easy to unit test.

const COMBO_WINDOW_MS: int = 1200
const MAX_COMBO: int = 5
const BASE_COIN_VALUE: int = 10


static func next_combo(previous_combo: int, ms_since_last: int) -> int:
	if ms_since_last >= 0 and ms_since_last <= COMBO_WINDOW_MS:
		return mini(previous_combo + 1, MAX_COMBO)
	return 1


static func coin_value(combo: int) -> int:
	return BASE_COIN_VALUE * clampi(combo, 1, MAX_COMBO)


static func is_new_high(score: int, best: int) -> bool:
	return score > best
