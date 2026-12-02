extends Node
## Current round state. Scenes read it and listen to its signals; only this script changes it.

signal score_changed(score: int, combo: int)
signal phase_changed(phase: int)

enum Phase { MENU, PLAYING, FINISHED }

var phase: Phase = Phase.MENU
var score: int = 0
var combo: int = 0
var last_round_was_high: bool = false

var _last_collect_ms: int = -1_000_000


func start_round() -> void:
	score = 0
	combo = 0
	_last_collect_ms = -1_000_000
	_set_phase(Phase.PLAYING)
	score_changed.emit(score, combo)


func collect_coin() -> int:
	if phase != Phase.PLAYING:
		return 0
	var now: int = Time.get_ticks_msec()
	combo = ScoreRules.next_combo(combo, now - _last_collect_ms)
	_last_collect_ms = now
	var value: int = ScoreRules.coin_value(combo)
	score += value
	score_changed.emit(score, combo)
	return value


func finish_round() -> void:
	if phase != Phase.PLAYING:
		return
	last_round_was_high = SaveManager.record_round(score)
	_set_phase(Phase.FINISHED)


func go_to_menu() -> void:
	_set_phase(Phase.MENU)


func _set_phase(next: Phase) -> void:
	phase = next
	phase_changed.emit(next)
