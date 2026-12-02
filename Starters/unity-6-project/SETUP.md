# Setup: Unity 6 Project

This starter holds only the files written out in [[Template - Unity 6 Project]]. The rest of the project comes from the scaffold tool.

Create the project in Unity Hub first (steps below), then copy this starter's `Assets/_Project/` folder, `.gitignore`, `.gitattributes` and `.github/` into it. Let Unity generate the `.meta` files and commit them.

## Editor setup (do these clicks once)
1. Unity Hub → **Installs** → install **Unity 6.3 LTS** with Windows Build Support (IL2CPP) and Web Build Support.
2. **New project** → template **Universal 3D** → name `MyUnityGame`.
3. **Edit → Project Settings → Editor**: Asset Serialization **Force Text**, Version Control mode **Visible Meta Files** (Unity 6 defaults; check).
4. **Project Settings → Player → Other Settings → Active Input Handling**: **Input System Package (New)**.
5. **Project Settings → Editor → Enter Play Mode Settings**: **Do not reload Domain or Scene** (fast play). `Services` resets itself, so this is safe.
6. Create the folders in the tree, then the scripts below. Wait for compile.
7. **Right-click `Assets/_Project/Resources` → Create → Game → Game Config**, name it `GameConfig`.
8. **File → New Scene → Basic (URP)**, save as `Assets/_Project/Scenes/Main.unity`. **File → Build Profiles → Scene List**: add `Main`, remove `SampleScene`.
9. Press Play in `Main`: a ground, a capsule (WASD / left stick) and gold coins appear; score top-left, best top-right.

### Packages (Window → Package Manager, or already present from the template)

| Package | ID | Why |
|---|---|---|
| Input System | `com.unity.inputsystem` | Project-wide actions, gamepad |
| Universal RP | `com.unity.render-pipelines.universal` | Renderer |
| Test Framework | `com.unity.test-framework` | NUnit EditMode/PlayMode tests |
| uGUI | `com.unity.ugui` | Runtime HUD (`UnityEngine.UI`) |

Let the Package Manager choose the versions verified for your editor; `packages-lock.json` pins them. Commit both files.

## Commands
### Run tests and builds locally (PowerShell)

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

### Ship

- **itch.io (WebGL)**: Player Settings → Publishing Settings → Compression **Gzip** or **Brotli** with **Decompression Fallback** on, build, then `butler push build/WebGL yourname/my-unity-game:html5`.
- **Windows/Steam**: IL2CPP backend for release builds; sign the exe ([[Code Signing and SmartScreen]]); Steam steps in [[Publishing Indie Games]].
- Tag the release commit (`git tag v0.1.0`) and keep the CI artifact.
