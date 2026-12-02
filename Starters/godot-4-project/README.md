# Godot 4 Project starter

Godot 4.7 game skeleton in typed GDScript: six autoloads (controls, events, audio, settings, save, game state), menu/HUD/game scenes, GUT tests, export presets, CI.

- **Template note:** [[Template - Godot 4 Project]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** godot, gdscript, gut, github-actions, butler
- **Check status:** Not built (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Godot 4.7.x (standard build) + matching export templates
- GUT from the AssetLib for tests

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Commands
#### Create

1. Install Godot 4.7.x (standard, not .NET) from godotengine.org or Steam. Install **export templates**: Editor → Manage Export Templates → Download and Install (must match the editor version exactly).
2. Make the folder, `git init`, create every file in this note, then open the folder's `project.godot` from the Project Manager (Import).
3. Install GUT from the AssetLib and enable the plugin (see Tests).
4. Open Project → Export once so Godot completes `export_presets.cfg`.
5. Commit.

#### Run, test, export locally (PowerShell)

Not run — check before use.
```powershell
# Point at your Godot console exe (prints output to the terminal)
$godot = "C:\Tools\Godot\Godot_v4.7-stable_win64_console.exe"

& $godot --path . # run the game
& $godot --headless --path . --import # re-import after adding assets
& $godot --headless -d -s --path "$PWD" addons/gut/gut_cmdln.gd -gexit # tests, exit code 1 on failure
New-Item -ItemType Directory -Force build\windows | Out-Null
& $godot --headless --path . --export-release "Windows Desktop" build/windows/CoinDash.exe
```

#### Ship (itch.io)

Not run — check before use.
```powershell
# butler: itch.io's uploader. Log in once (opens a browser): butler login
butler push build/web yourname/coin-dash:html5 --userversion 0.1.0
butler push build/windows yourname/coin-dash:windows --userversion 0.1.0
```
On the itch.io page, set the HTML5 upload to "This file will be played in the browser" and the viewport to 1280×720. Steam and other stores: [[Publishing Indie Games]]. Windows exe signing and SmartScreen: [[Code Signing and SmartScreen]].

## Build status

**This folder:** Not built 2026-12-02: Godot is not run here. YAML/JSON files parse. The note marks every block "Not run".

**The note's own check:** Not built by the note: every block is marked "Not run — check before use" (versions checked against docs on 2026-11-28).

Details of the note's build check (dates, versions, what changed) are in [[Template - Godot 4 Project]]; read its "Unverified / changes fast" section before relying on versions.

## Not included

- `addons/gut/` (install GUT from the AssetLib)
- Generated `.godot/` folder and `*.import` files (Godot makes them on first open)

## Files

```text
.gitattributes
.github/workflows/ci.yml
.gitignore
.gutconfig.json
README.md
default_bus_layout.tres
export_presets.cfg
icon.svg
project.godot
scenes/game/coin.gd
scenes/game/coin.tscn
scenes/game/game.gd
scenes/game/game.tscn
scenes/game/player.gd
scenes/game/player.tscn
scenes/main/main.gd
scenes/main/main.tscn
scenes/ui/hud.gd
scenes/ui/hud.tscn
scenes/ui/main_menu.gd
scenes/ui/main_menu.tscn
scripts/autoload/audio.gd
scripts/autoload/controls.gd
scripts/autoload/events.gd
scripts/autoload/game_state.gd
scripts/autoload/save_manager.gd
scripts/autoload/settings.gd
scripts/rules/score_rules.gd
test/unit/test_save_manager.gd
test/unit/test_score_rules.gd
```
