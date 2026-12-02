# Unity 6 Project starter

Unity 6.3 LTS (URP) game skeleton: asmdef split, service locator, JSON save system, coin-collect sample, HUD, editor menu + build script, EditMode/PlayMode tests and GameCI.

- **Template note:** [[Template - Unity 6 Project]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** unity, csharp, urp, input-system, unity-test-framework, gameci, git-lfs
- **Check status:** Not built (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Unity Hub + Unity 6.3 LTS (6000.3.x) with Windows (IL2CPP) and Web build support
- GitHub secrets for GameCI (see the note)

## Start here

This folder is not a complete project on its own. Follow **SETUP.md** first: it runs the scaffold command and then copies these files over the generated project.

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Editor setup (do these clicks once)
1. Unity Hub → **Installs** → install **Unity 6.3 LTS** with Windows Build Support (IL2CPP) and Web Build Support.
2. **New project** → template **Universal 3D** → name `MyUnityGame`.
3. **Edit → Project Settings → Editor**: Asset Serialization **Force Text**, Version Control mode **Visible Meta Files** (Unity 6 defaults; check).
4. **Project Settings → Player → Other Settings → Active Input Handling**: **Input System Package (New)**.
5. **Project Settings → Editor → Enter Play Mode Settings**: **Do not reload Domain or Scene** (fast play). `Services` resets itself, so this is safe.
6. Create the folders in the tree, then the scripts below. Wait for compile.
7. **Right-click `Assets/_Project/Resources` → Create → Game → Game Config**, name it `GameConfig`.
8. **File → New Scene → Basic (URP)**, save as `Assets/_Project/Scenes/Main.unity`. **File → Build Profiles → Scene List**: add `Main`, remove `SampleScene`.
9. Press Play in `Main`: a ground, a capsule (WASD / left stick) and gold coins appear; score top-left, best top-right.

#### Packages (Window → Package Manager, or already present from the template)

| Package | ID | Why |
|---|---|---|
| Input System | `com.unity.inputsystem` | Project-wide actions, gamepad |
| Universal RP | `com.unity.render-pipelines.universal` | Renderer |
| Test Framework | `com.unity.test-framework` | NUnit EditMode/PlayMode tests |
| uGUI | `com.unity.ugui` | Runtime HUD (`UnityEngine.UI`) |

Let the Package Manager choose the versions verified for your editor; `packages-lock.json` pins them. Commit both files.

### Commands
#### Run tests and builds locally (PowerShell)

Not run — check before use.
```powershell
# Use the exact editor folder Unity Hub installed (6000.3.x)
$unity = "C:\Program Files\Unity\Hub\Editor\6000.3.0f1\Editor\Unity.exe"
New-Item -ItemType Directory -Force artifacts | Out-Null

# EditMode tests (no -quit with -runTests; Unity exits by itself, exit code 2 = failures)
& $unity -batchmode -nographics -projectPath . -runTests -testPlatform EditMode `
  -testResults artifacts\editmode.xml -logFile artifacts\editmode.log

# PlayMode tests
& $unity -batchmode -projectPath . -runTests -testPlatform PlayMode `
  -testResults artifacts\playmode.xml -logFile artifacts\playmode.log

# Windows build via BuildScript (close the editor first: one Unity per project)
& $unity -batchmode -quit -nographics -projectPath . `
  -executeMethod Game.Editor.BuildScript.BuildWindows -logFile artifacts\build.log
```

In the editor: **Window → General → Test Runner** shows both tabs.

#### Ship

- **itch.io (WebGL)**: Player Settings → Publishing Settings → Compression **Gzip** or **Brotli** with **Decompression Fallback** on, build, then `butler push build/WebGL yourname/my-unity-game:html5`.
- **Windows/Steam**: IL2CPP backend for release builds; sign the exe ([[Code Signing and SmartScreen]]); Steam steps in [[Publishing Indie Games]].
- Tag the release commit (`git tag v0.1.0`) and keep the CI artifact.

## Build status

**This folder:** Not built 2026-12-02: Unity is not run here. The note marks every block "Not run".

**The note's own check:** Not built by the note: every block is marked "Not run — check before use" (versions checked against docs on 2026-11-28).

Details of the note's build check (dates, versions, what changed) are in [[Template - Unity 6 Project]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `SETUP.md`: the scaffold commands from the note and how to copy these files over the generated project.

## Not included

- Everything the Unity editor creates (`ProjectSettings/`, `Packages/manifest.json`, `.meta` files, `Main.unity`, `GameConfig.asset`), see SETUP.md

## Files

```text
.gitattributes
.github/workflows/ci.yml
.gitignore
Assets/_Project/Scripts/Editor/BuildScript.cs
Assets/_Project/Scripts/Editor/Game.Editor.asmdef
Assets/_Project/Scripts/Editor/SaveMenu.cs
Assets/_Project/Scripts/Runtime/Core/Bootstrapper.cs
Assets/_Project/Scripts/Runtime/Core/GameConfig.cs
Assets/_Project/Scripts/Runtime/Core/GameRunner.cs
Assets/_Project/Scripts/Runtime/Core/Services.cs
Assets/_Project/Scripts/Runtime/Game.Runtime.asmdef
Assets/_Project/Scripts/Runtime/Gameplay/CameraFollow.cs
Assets/_Project/Scripts/Runtime/Gameplay/CoinSpawner.cs
Assets/_Project/Scripts/Runtime/Gameplay/Collectible.cs
Assets/_Project/Scripts/Runtime/Gameplay/PlayerController.cs
Assets/_Project/Scripts/Runtime/Gameplay/SampleSceneBuilder.cs
Assets/_Project/Scripts/Runtime/Gameplay/ScoreRules.cs
Assets/_Project/Scripts/Runtime/Gameplay/ScoreService.cs
Assets/_Project/Scripts/Runtime/Save/ISaveSystem.cs
Assets/_Project/Scripts/Runtime/Save/JsonSaveSystem.cs
Assets/_Project/Scripts/Runtime/Save/SaveData.cs
Assets/_Project/Scripts/Runtime/UI/HudView.cs
Assets/_Project/Tests/EditMode/Game.Tests.EditMode.asmdef
Assets/_Project/Tests/EditMode/JsonSaveSystemTests.cs
Assets/_Project/Tests/EditMode/ScoreRulesTests.cs
Assets/_Project/Tests/PlayMode/CollectibleTests.cs
Assets/_Project/Tests/PlayMode/Game.Tests.PlayMode.asmdef
Assets/_Project/Tests/PlayMode/MemorySaveSystem.cs
README.md
SETUP.md
```
