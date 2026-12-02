extends Node
## Bus volumes, a small SFX voice pool and one music player.

const SFX_VOICES: int = 8
const MIN_LINEAR: float = 0.0001

var _sfx_players: Array[AudioStreamPlayer] = []
var _next_voice: int = 0
var _music: AudioStreamPlayer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS # keep playing while paused
	for i: int in SFX_VOICES:
		var player := AudioStreamPlayer.new()
		player.bus = &"SFX"
		add_child(player)
		_sfx_players.append(player)
	_music = AudioStreamPlayer.new()
	_music.bus = &"Music"
	add_child(_music)


func play_sfx(stream: AudioStream, pitch_jitter: float = 0.05) -> void:
	if stream == null:
		return
	var player: AudioStreamPlayer = _sfx_players[_next_voice]
	_next_voice = (_next_voice + 1) % SFX_VOICES
	player.stream = stream
	player.pitch_scale = 1.0 + randf_range(-pitch_jitter, pitch_jitter)
	player.play()


func play_music(stream: AudioStream) -> void:
	if stream == null or _music.stream == stream:
		return
	_music.stream = stream
	_music.play()


func stop_music() -> void:
	_music.stop()


## value is 0..1 (slider position). Mutes at 0.
func set_bus_linear(bus_name: StringName, value: float) -> void:
	var index: int = AudioServer.get_bus_index(bus_name)
	if index < 0:
		push_warning("Audio bus %s not found" % bus_name)
		return
	AudioServer.set_bus_volume_db(index, linear_to_db(maxf(value, MIN_LINEAR)))
	AudioServer.set_bus_mute(index, value <= 0.0)
