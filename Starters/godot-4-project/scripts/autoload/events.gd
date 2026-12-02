extends Node
## Global signal bus. Name signals as facts ("round_finished"), not commands.
## Only cross-scene messages live here; parent/child talk uses normal signals.

@warning_ignore("unused_signal")
signal play_requested
@warning_ignore("unused_signal")
signal menu_requested
@warning_ignore("unused_signal")
signal round_finished(final_score: int)
