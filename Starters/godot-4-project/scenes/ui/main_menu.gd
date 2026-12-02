extends Control

@onready var _best_label: Label = %BestLabel
@onready var _play_button: Button = %PlayButton
@onready var _music_slider: HSlider = %MusicSlider
@onready var _sfx_slider: HSlider = %SfxSlider
@onready var _fullscreen_check: CheckBox = %FullscreenCheck
@onready var _quit_button: Button = %QuitButton


func _ready() -> void:
	var best: int = SaveManager.get_high_score()
	_best_label.text = "Best: %d%s" % [best, "  (new!)" if GameState.last_round_was_high else ""]

	# set_value_no_signal: show saved values without re-saving them
	_music_slider.set_value_no_signal(Settings.music_volume)
	_sfx_slider.set_value_no_signal(Settings.sfx_volume)
	_fullscreen_check.set_pressed_no_signal(Settings.fullscreen)
	_fullscreen_check.visible = not OS.has_feature("web")
	_quit_button.visible = not OS.has_feature("web")

	_play_button.pressed.connect(func() -> void: Events.play_requested.emit())
	_music_slider.value_changed.connect(Settings.set_music_volume)
	_sfx_slider.value_changed.connect(Settings.set_sfx_volume)
	_fullscreen_check.toggled.connect(Settings.set_fullscreen)
	_quit_button.pressed.connect(func() -> void: get_tree().quit())

	_play_button.grab_focus() # keyboard/gamepad navigation works immediately
