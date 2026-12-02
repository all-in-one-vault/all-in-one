---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [unity, csharp, template, buildkit, gamedev]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "A complete file-by-file Unity 6 (6.3 LTS) URP project skeleton: folder layout under Assets/_Project, assembly definitions, Input System with project-wide actions and a code fallback, a ScriptableObject config, a tiny service locator with code bootstrap, an atomic JSON save system, a sample collect-coins feature built from code, EditMode and PlayMode tests, .gitignore + Git LFS, a batch BuildScript and a GameCI workflow."
use-when: ["starting a new Unity 6 game with Git and CI", "asking an AI to scaffold a Unity project file by file", "setting up asmdefs, a save system and services the same way every time", "adding Unity Test Framework tests and GameCI builds", "making sure Library/ and big binaries never land in Git"]
stack: [unity, csharp, urp, input-system, unity-test-framework, gameci, git-lfs]
level: intermediate
---

# Template - Unity 6 Project

> [!summary] TL;DR
> - **Unity 6.3 LTS** (editor `6000.3.x`) with the **Universal 3D (URP)** template. Built-in RP is deprecated from 6.5, so URP from day one.
> - All your work lives in **`Assets/_Project/`**, split into **asmdefs**: `Game.Runtime`, `Game.Editor`, `Game.Tests.EditMode`, `Game.Tests.PlayMode`. Faster compiles and enforced boundaries.
> - **No scene wiring needed**: a `[RuntimeInitializeOnLoadMethod]` **Bootstrapper** registers services (config, save, score) in a tiny **service locator**, and the sample builds its objects from code. An AI can recreate it from text alone.
> - **Input System** project-wide actions (`InputSystem.actions`, map `Player/Move`) with a code-built fallback action. **ScriptableObject** `GameConfig` in `Resources/` holds every tunable number.
> - **Save**: `JsonUtility` + write-to-temp-then-`File.Replace`, versioned, corrupt-file safe. Pure maths in `ScoreRules` is tested in EditMode; the trigger pickup is tested in PlayMode.
> - **Git**: Unity `.gitignore`, **Git LFS** for binaries, Force Text serialization. **GameCI** `unity-test-runner@v4` + `unity-builder@v4` for tests and Windows/WebGL builds.

## Use this note when

- You want a Unity repo that compiles, tests and builds in CI before any gameplay exists.
- An AI needs the exact files and editor steps to recreate a clean Unity project.
- Read instead: [[Unity 6 Crash Course]] to learn the engine, pricing and versions; [[Orb Rush in Unity 6 and Unreal 5]] for a full game build; [[Save Systems and Settings Menus]] for save design; [[Testing in Game Engines]] for test strategy; [[Publishing Indie Games]] for stores.

## Decision guide

| If… | Then… |
|---|---|
| Shipping within a year | 6.3 LTS (this template) |
| Need a feature only in 6.5/6.6 | Use that update release, but expect more upgrades before 6.7 LTS |
| 2D game | Create from **Universal 2D**; keep the same `_Project` layout and asmdefs |
| Project grows past ~20 services | Swap `Services` for VContainer or Zenject-style DI; keep the interfaces |
| Many assets / DLC | Add Addressables ([[Unity 6 Crash Course]]) |
| Personal licence in CI | `UNITY_LICENSE` + `UNITY_EMAIL` + `UNITY_PASSWORD` secrets; Pro uses `UNITY_SERIAL` |

## File tree

Not run — check before use.
```text
MyUnityGame/
├─ .github/
│  └─ workflows/
│     └─ ci.yml
├─ Assets/
│  ├─ _Project/
│  │  ├─ Resources/
│  │  │  └─ GameConfig.asset              (created in the editor from the menu)
│  │  ├─ Scenes/
│  │  │  └─ Main.unity                    (created in the editor, empty URP scene)
│  │  ├─ Scripts/
│  │  │  ├─ Editor/
│  │  │  │  ├─ BuildScript.cs
│  │  │  │  ├─ Game.Editor.asmdef
│  │  │  │  └─ SaveMenu.cs
│  │  │  └─ Runtime/
│  │  │     ├─ Core/
│  │  │     │  ├─ Bootstrapper.cs
│  │  │     │  ├─ GameConfig.cs
│  │  │     │  ├─ GameRunner.cs
│  │  │     │  └─ Services.cs
│  │  │     ├─ Gameplay/
│  │  │     │  ├─ CameraFollow.cs
│  │  │     │  ├─ CoinSpawner.cs
│  │  │     │  ├─ Collectible.cs
│  │  │     │  ├─ PlayerController.cs
│  │  │     │  ├─ SampleSceneBuilder.cs
│  │  │     │  ├─ ScoreRules.cs
│  │  │     │  └─ ScoreService.cs
│  │  │     ├─ Save/
│  │  │     │  ├─ ISaveSystem.cs
│  │  │     │  ├─ JsonSaveSystem.cs
│  │  │     │  └─ SaveData.cs
│  │  │     ├─ UI/
│  │  │     │  └─ HudView.cs
│  │  │     └─ Game.Runtime.asmdef
│  │  └─ Tests/
│  │     ├─ EditMode/
│  │     │  ├─ Game.Tests.EditMode.asmdef
│  │     │  ├─ JsonSaveSystemTests.cs
│  │     │  └─ ScoreRulesTests.cs
│  │     └─ PlayMode/
│  │        ├─ CollectibleTests.cs
│  │        ├─ Game.Tests.PlayMode.asmdef
│  │        └─ MemorySaveSystem.cs
│  ├─ Settings/                           (URP assets from the template; leave in place)
│  └─ InputSystem_Actions.inputactions    (project-wide actions from the template)
├─ Packages/
│  ├─ manifest.json                       (generated; packages listed below)
│  └─ packages-lock.json
├─ ProjectSettings/                       (generated; commit all of it)
├─ .gitattributes
└─ .gitignore

Generated, git-ignored: Library/, Temp/, Obj/, Logs/, UserSettings/, Build/, build/, artifacts/, *.csproj, *.sln
```

Every file under `Assets/` gets a `.meta` file from Unity. **Commit every `.meta`**; never hand-write them.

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

## Repo files

### `.gitignore`

Not run — check before use.
```gitignore
# Unity generated
/[Ll]ibrary/
/[Tt]emp/
/[Oo]bj/
/[Ll]ogs/
/[Uu]ser[Ss]ettings/
/[Mm]emoryCaptures/
/[Rr]ecordings/

# Builds and CI output
/[Bb]uild/
/[Bb]uilds/
/artifacts/

# IDE
.vs/
.idea/
*.csproj
*.sln
*.slnx
*.suo
*.user
*.userprefs
*.pidb
*.booproj
*.svd
*.pdb
*.mdb
*.opendb
*.VC.db

# Meta files for ignored generated files
*.pidb.meta
*.pdb.meta
*.mdb.meta

# Crash and OS files
sysinfo.txt
crashlytics-build.properties
.DS_Store
Thumbs.db

# Packaged outputs
*.apk
*.aab
*.unitypackage
*.app
```

### `.gitattributes`

Not run — check before use.
```gitattributes
* text=auto

# Unity YAML: text, LF, merge with UnityYAMLMerge if configured
*.unity text eol=lf merge=unityyamlmerge
*.prefab text eol=lf merge=unityyamlmerge
*.asset text eol=lf merge=unityyamlmerge
*.mat text eol=lf merge=unityyamlmerge
*.anim text eol=lf merge=unityyamlmerge
*.controller text eol=lf merge=unityyamlmerge
*.meta text eol=lf
*.cs text eol=lf diff=csharp
*.asmdef text eol=lf
*.inputactions text eol=lf

# Git LFS: binaries
*.png filter=lfs diff=lfs merge=lfs -text
*.jpg filter=lfs diff=lfs merge=lfs -text
*.jpeg filter=lfs diff=lfs merge=lfs -text
*.psd filter=lfs diff=lfs merge=lfs -text
*.tga filter=lfs diff=lfs merge=lfs -text
*.tif filter=lfs diff=lfs merge=lfs -text
*.exr filter=lfs diff=lfs merge=lfs -text
*.hdr filter=lfs diff=lfs merge=lfs -text
*.fbx filter=lfs diff=lfs merge=lfs -text
*.obj filter=lfs diff=lfs merge=lfs -text
*.blend filter=lfs diff=lfs merge=lfs -text
*.wav filter=lfs diff=lfs merge=lfs -text
*.mp3 filter=lfs diff=lfs merge=lfs -text
*.ogg filter=lfs diff=lfs merge=lfs -text
*.mp4 filter=lfs diff=lfs merge=lfs -text
*.ttf filter=lfs diff=lfs merge=lfs -text
*.otf filter=lfs diff=lfs merge=lfs -text
*.a filter=lfs diff=lfs merge=lfs -text
*.dll filter=lfs diff=lfs merge=lfs -text
```

Run `git lfs install` once per machine **before** the first commit that adds binaries. GitHub's free LFS quota is small; check it before storing big art there ([[Git and GitHub Workflow for a Solo Dev]]).

## Assembly definitions

### `Assets/_Project/Scripts/Runtime/Game.Runtime.asmdef`

Not run — check before use.
```json
{
  "name": "Game.Runtime",
  "rootNamespace": "Game",
  "references": [
    "Unity.InputSystem",
    "UnityEngine.UI"
  ],
  "includePlatforms": [],
  "excludePlatforms": [],
  "allowUnsafeCode": false,
  "overrideReferences": false,
  "precompiledReferences": [],
  "autoReferenced": true,
  "defineConstraints": [],
  "versionDefines": [],
  "noEngineReferences": false
}
```

### `Assets/_Project/Scripts/Editor/Game.Editor.asmdef`

Not run — check before use.
```json
{
  "name": "Game.Editor",
  "rootNamespace": "Game.Editor",
  "references": [
    "Game.Runtime"
  ],
  "includePlatforms": [
    "Editor"
  ],
  "excludePlatforms": [],
  "allowUnsafeCode": false,
  "overrideReferences": false,
  "precompiledReferences": [],
  "autoReferenced": true,
  "defineConstraints": [],
  "versionDefines": [],
  "noEngineReferences": false
}
```

### `Assets/_Project/Tests/EditMode/Game.Tests.EditMode.asmdef`

Not run — check before use.
```json
{
  "name": "Game.Tests.EditMode",
  "rootNamespace": "Game.Tests",
  "references": [
    "Game.Runtime",
    "UnityEngine.TestRunner",
    "UnityEditor.TestRunner"
  ],
  "includePlatforms": [
    "Editor"
  ],
  "excludePlatforms": [],
  "allowUnsafeCode": false,
  "overrideReferences": true,
  "precompiledReferences": [
    "nunit.framework.dll"
  ],
  "autoReferenced": false,
  "defineConstraints": [
    "UNITY_INCLUDE_TESTS"
  ],
  "versionDefines": [],
  "noEngineReferences": false
}
```

### `Assets/_Project/Tests/PlayMode/Game.Tests.PlayMode.asmdef`

Not run — check before use.
```json
{
  "name": "Game.Tests.PlayMode",
  "rootNamespace": "Game.Tests",
  "references": [
    "Game.Runtime",
    "UnityEngine.TestRunner"
  ],
  "includePlatforms": [],
  "excludePlatforms": [],
  "allowUnsafeCode": false,
  "overrideReferences": true,
  "precompiledReferences": [
    "nunit.framework.dll"
  ],
  "autoReferenced": false,
  "defineConstraints": [
    "UNITY_INCLUDE_TESTS"
  ],
  "versionDefines": [],
  "noEngineReferences": false
}
```

Dependency direction: Tests → Runtime, Editor → Runtime. Runtime never references Editor or Tests.

## Runtime: core

### `Core/Services.cs`

Not run — check before use.
```csharp
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Game.Core
{
    /// <summary>
    /// Tiny service locator. Register in Bootstrapper; Get in Awake/Start.
    /// Register replaces an existing entry, which lets tests swap in fakes.
    /// </summary>
    public static class Services
    {
        private static readonly Dictionary<Type, object> Registry = new Dictionary<Type, object>();

        public static void Register<T>(T service) where T : class
        {
            if (service == null)
            {
                throw new ArgumentNullException(nameof(service));
            }

            Registry[typeof(T)] = service;
        }

        public static T Get<T>() where T : class
        {
            if (Registry.TryGetValue(typeof(T), out object service))
            {
                return (T)service;
            }

            throw new InvalidOperationException(
                $"Service {typeof(T).Name} is not registered. Register it in Bootstrapper.");
        }

        public static bool TryGet<T>(out T service) where T : class
        {
            if (Registry.TryGetValue(typeof(T), out object found))
            {
                service = (T)found;
                return true;
            }

            service = null;
            return false;
        }

        public static void Clear() => Registry.Clear();

        // Runs before BeforeSceneLoad on every play, so "no domain reload" mode stays clean.
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        private static void ResetOnEnterPlay() => Registry.Clear();
    }
}
```

### `Core/GameConfig.cs`

Not run — check before use.
```csharp
using UnityEngine;

namespace Game.Core
{
    /// <summary>Every tunable number in one asset: Assets/_Project/Resources/GameConfig.asset.</summary>
    [CreateAssetMenu(fileName = "GameConfig", menuName = "Game/Game Config")]
    public sealed class GameConfig : ScriptableObject
    {
        public const string ResourcePath = "GameConfig";

        [Header("Player")]
        [SerializeField, Min(0.1f)] private float moveSpeed = 6f;

        [Header("Coins")]
        [SerializeField, Min(1)] private int baseCoinValue = 10;
        [SerializeField, Min(1)] private int maxCoins = 8;
        [SerializeField, Min(0.1f)] private float spawnInterval = 1.5f;
        [SerializeField, Min(2f)] private float arenaHalfSize = 12f;

        [Header("Flow")]
        [SerializeField] private string sampleSceneName = "Main";
        [SerializeField, Min(1f)] private float autosaveSeconds = 10f;

        public float MoveSpeed => moveSpeed;
        public int BaseCoinValue => baseCoinValue;
        public int MaxCoins => maxCoins;
        public float SpawnInterval => spawnInterval;
        public float ArenaHalfSize => arenaHalfSize;
        public string SampleSceneName => sampleSceneName;
        public float AutosaveSeconds => autosaveSeconds;
    }
}
```

### `Core/Bootstrapper.cs`

Not run — check before use.
```csharp
using System.IO;
using Game.Gameplay;
using Game.Save;
using UnityEngine;

namespace Game.Core
{
    /// <summary>Composition root. Runs once per play session, before the first scene loads.</summary>
    public static class Bootstrapper
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        private static void Init()
        {
            GameConfig config = Resources.Load<GameConfig>(GameConfig.ResourcePath);
            if (config == null)
            {
                Debug.LogWarning("GameConfig asset not found in Resources; using defaults.");
                config = ScriptableObject.CreateInstance<GameConfig>();
            }

            Services.Register(config);

            ISaveSystem save = new JsonSaveSystem(Path.Combine(Application.persistentDataPath, "save.json"));
            Services.Register(save);
            Services.Register(new ScoreService(config, save));

            var root = new GameObject("[Game]");
            Object.DontDestroyOnLoad(root);
            root.AddComponent<GameRunner>();
        }
    }
}
```

### `Core/GameRunner.cs`

Not run — check before use.
```csharp
using Game.Gameplay;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Game.Core
{
    /// <summary>Lives for the whole session: builds the sample in the Main scene and autosaves.</summary>
    public sealed class GameRunner : MonoBehaviour
    {
        private GameConfig _config;
        private ScoreService _score;
        private float _nextSaveAt;

        private void Start()
        {
            _config = Services.Get<GameConfig>();
            _score = Services.Get<ScoreService>();
            _nextSaveAt = Time.unscaledTime + _config.AutosaveSeconds;

            SceneManager.sceneLoaded += OnSceneLoaded;
            BuildIfSampleScene(SceneManager.GetActiveScene());
        }

        private void OnDestroy()
        {
            SceneManager.sceneLoaded -= OnSceneLoaded;
        }

        private void Update()
        {
            if (Time.unscaledTime >= _nextSaveAt)
            {
                _nextSaveAt = Time.unscaledTime + _config.AutosaveSeconds;
                _score.SaveIfDirty();
            }
        }

        // Mobile: the OS can kill a paused app without calling OnApplicationQuit.
        private void OnApplicationPause(bool paused)
        {
            if (paused)
            {
                _score?.SaveIfDirty();
            }
        }

        private void OnApplicationQuit()
        {
            _score?.SaveIfDirty();
        }

        private void OnSceneLoaded(Scene scene, LoadSceneMode mode) => BuildIfSampleScene(scene);

        private void BuildIfSampleScene(Scene scene)
        {
            if (scene.name == _config.SampleSceneName)
            {
                SampleSceneBuilder.Build(_config);
            }
        }
    }
}
```

## Runtime: save

### `Save/SaveData.cs`

Not run — check before use.
```csharp
using System;

namespace Game.Save
{
    /// <summary>Serialized with JsonUtility: public fields only, no properties or dictionaries.</summary>
    [Serializable]
    public sealed class SaveData
    {
        public const int CurrentVersion = 1;

        public int version = CurrentVersion;
        public int highScore;
        public int totalCoins;
    }
}
```

### `Save/ISaveSystem.cs`

Not run — check before use.
```csharp
namespace Game.Save
{
    public interface ISaveSystem
    {
        SaveData Load();

        bool Save(SaveData data);

        void Delete();
    }
}
```

### `Save/JsonSaveSystem.cs`

Not run — check before use.
```csharp
using System;
using System.IO;
using UnityEngine;

namespace Game.Save
{
    /// <summary>
    /// JSON file save. Writes to a temp file, then swaps it in, so a crash mid-write
    /// never leaves a half-written save. A corrupt file is kept as .bad and defaults load.
    /// </summary>
    public sealed class JsonSaveSystem : ISaveSystem
    {
        public JsonSaveSystem(string path)
        {
            FilePath = path ?? throw new ArgumentNullException(nameof(path));
        }

        public string FilePath { get; }

        public SaveData Load()
        {
            if (!File.Exists(FilePath))
            {
                return new SaveData();
            }

            try
            {
                string json = File.ReadAllText(FilePath);
                SaveData data = JsonUtility.FromJson<SaveData>(json);
                return data == null ? new SaveData() : Migrate(data);
            }
            catch (Exception e) when (e is ArgumentException || e is IOException || e is UnauthorizedAccessException)
            {
                Debug.LogWarning($"Save unreadable ({e.Message}); keeping a copy and starting fresh.");
                TryBackupCorrupt();
                return new SaveData();
            }
        }

        public bool Save(SaveData data)
        {
            if (data == null)
            {
                throw new ArgumentNullException(nameof(data));
            }

            data.version = SaveData.CurrentVersion;
            string tempPath = FilePath + ".tmp";
            try
            {
                string directory = Path.GetDirectoryName(FilePath);
                if (!string.IsNullOrEmpty(directory))
                {
                    Directory.CreateDirectory(directory);
                }

                File.WriteAllText(tempPath, JsonUtility.ToJson(data, prettyPrint: true));
                if (File.Exists(FilePath))
                {
                    File.Replace(tempPath, FilePath, destinationBackupFileName: null);
                }
                else
                {
                    File.Move(tempPath, FilePath);
                }

                return true;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                Debug.LogError($"Save failed: {e.Message}");
                return false;
            }
        }

        public void Delete()
        {
            if (File.Exists(FilePath))
            {
                File.Delete(FilePath);
            }
        }

        // Step old versions forward. Never edit a step after it has shipped.
        private static SaveData Migrate(SaveData data)
        {
            while (data.version < SaveData.CurrentVersion)
            {
                data.version++;
                switch (data.version)
                {
                    // case 2: data.gems = 0; break;
                    default:
                        break;
                }
            }

            return data;
        }

        private void TryBackupCorrupt()
        {
            try
            {
                File.Copy(FilePath, FilePath + ".bad", overwrite: true);
            }
            catch (IOException)
            {
                // Best effort only.
            }
        }
    }
}
```

## Runtime: gameplay (the sample feature)

### `Gameplay/ScoreRules.cs`

Not run — check before use.
```csharp
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>Pure scoring rules. No Unity objects, so EditMode tests are instant.</summary>
    public static class ScoreRules
    {
        public const float ComboWindowSeconds = 1.2f;
        public const int MaxCombo = 5;

        public static int NextCombo(int previousCombo, float secondsSinceLast)
        {
            if (secondsSinceLast >= 0f && secondsSinceLast <= ComboWindowSeconds)
            {
                return Mathf.Min(previousCombo + 1, MaxCombo);
            }

            return 1;
        }

        public static int CoinValue(int baseValue, int combo)
        {
            return baseValue * Mathf.Clamp(combo, 1, MaxCombo);
        }
    }
}
```

### `Gameplay/ScoreService.cs`

Not run — check before use.
```csharp
using System;
using Game.Core;
using Game.Save;

namespace Game.Gameplay
{
    /// <summary>Owns score, combo and the persistent high score. Plain C#, no MonoBehaviour.</summary>
    public sealed class ScoreService
    {
        private readonly GameConfig _config;
        private readonly ISaveSystem _save;
        private readonly SaveData _data;
        private float _lastCollectTime = float.NegativeInfinity;

        public ScoreService(GameConfig config, ISaveSystem save)
        {
            _config = config ?? throw new ArgumentNullException(nameof(config));
            _save = save ?? throw new ArgumentNullException(nameof(save));
            _data = _save.Load();
        }

        /// <summary>score, combo</summary>
        public event Action<int, int> ScoreChanged;

        public int Score { get; private set; }

        public int Combo { get; private set; }

        public int HighScore => _data.highScore;

        public bool IsDirty { get; private set; }

        /// <param name="now">Pass Time.time; tests pass fixed values.</param>
        public int Collect(float now)
        {
            Combo = ScoreRules.NextCombo(Combo, now - _lastCollectTime);
            _lastCollectTime = now;

            int value = ScoreRules.CoinValue(_config.BaseCoinValue, Combo);
            Score += value;
            _data.totalCoins++;
            if (Score > _data.highScore)
            {
                _data.highScore = Score;
            }

            IsDirty = true;
            ScoreChanged?.Invoke(Score, Combo);
            return value;
        }

        public void ResetRound()
        {
            Score = 0;
            Combo = 0;
            _lastCollectTime = float.NegativeInfinity;
            ScoreChanged?.Invoke(Score, Combo);
        }

        public void SaveIfDirty()
        {
            if (IsDirty && _save.Save(_data))
            {
                IsDirty = false;
            }
        }
    }
}
```

### `Gameplay/PlayerController.cs`

Not run — check before use.
```csharp
using Game.Core;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Game.Gameplay
{
    /// <summary>Top-down mover on a CharacterController, reading the Input System "Player/Move" action.</summary>
    [RequireComponent(typeof(CharacterController))]
    public sealed class PlayerController : MonoBehaviour
    {
        private const float Gravity = -20f;
        private const float TurnSpeed = 12f;

        private CharacterController _controller;
        private InputAction _move;
        private bool _ownsAction;
        private float _speed = 6f;
        private float _verticalVelocity;

        private void Awake()
        {
            _controller = GetComponent<CharacterController>();
            if (Services.TryGet(out GameConfig config))
            {
                _speed = config.MoveSpeed;
            }

            // Project-wide actions (Project Settings → Input System Package). Fallback if missing.
            _move = InputSystem.actions != null ? InputSystem.actions.FindAction("Player/Move") : null;
            if (_move == null)
            {
                _move = CreateFallbackMoveAction();
                _ownsAction = true;
            }
        }

        private void OnEnable() => _move.Enable();

        private void OnDisable()
        {
            if (_ownsAction)
            {
                _move.Disable(); // never disable shared project-wide actions
            }
        }

        private void OnDestroy()
        {
            if (_ownsAction)
            {
                _move.Dispose();
            }
        }

        private void Update()
        {
            Vector2 input = _move.ReadValue<Vector2>();
            var direction = new Vector3(input.x, 0f, input.y);
            if (direction.sqrMagnitude > 1f)
            {
                direction.Normalize();
            }

            _verticalVelocity = _controller.isGrounded ? -1f : _verticalVelocity + Gravity * Time.deltaTime;
            Vector3 velocity = direction * _speed + Vector3.up * _verticalVelocity;
            _controller.Move(velocity * Time.deltaTime);

            if (direction.sqrMagnitude > 0.01f)
            {
                Quaternion target = Quaternion.LookRotation(direction, Vector3.up);
                transform.rotation = Quaternion.Slerp(transform.rotation, target, TurnSpeed * Time.deltaTime);
            }
        }

        private static InputAction CreateFallbackMoveAction()
        {
            var action = new InputAction("Move", InputActionType.Value, expectedControlType: "Vector2");
            action.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/w")
                .With("Down", "<Keyboard>/s")
                .With("Left", "<Keyboard>/a")
                .With("Right", "<Keyboard>/d");
            action.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/upArrow")
                .With("Down", "<Keyboard>/downArrow")
                .With("Left", "<Keyboard>/leftArrow")
                .With("Right", "<Keyboard>/rightArrow");
            action.AddBinding("<Gamepad>/leftStick");
            return action;
        }
    }
}
```

### `Gameplay/Collectible.cs`

Not run — check before use.
```csharp
using Game.Core;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>Trigger pickup. Needs a trigger collider and a kinematic Rigidbody on the same object.</summary>
    [RequireComponent(typeof(Collider))]
    public sealed class Collectible : MonoBehaviour
    {
        [SerializeField] private float spinDegreesPerSecond = 90f;

        private bool _collected;

        private void Update()
        {
            transform.Rotate(0f, spinDegreesPerSecond * Time.deltaTime, 0f, Space.World);
        }

        private void OnTriggerEnter(Collider other)
        {
            if (_collected || other.GetComponent<PlayerController>() == null)
            {
                return;
            }

            _collected = true;
            Services.Get<ScoreService>().Collect(Time.time);
            Destroy(gameObject);
        }
    }
}
```

### `Gameplay/CoinSpawner.cs`

Not run — check before use.
```csharp
using Game.Core;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>Keeps up to MaxCoins coins alive inside the arena.</summary>
    public sealed class CoinSpawner : MonoBehaviour
    {
        private static readonly Color CoinColor = new Color(1f, 0.78f, 0.16f);

        private GameConfig _config;
        private float _nextSpawnAt;

        private void Start()
        {
            _config = Services.Get<GameConfig>();
            for (int i = 0; i < 3; i++)
            {
                Spawn();
            }
        }

        private void Update()
        {
            if (Time.time < _nextSpawnAt)
            {
                return;
            }

            _nextSpawnAt = Time.time + _config.SpawnInterval;
            if (transform.childCount < _config.MaxCoins)
            {
                Spawn();
            }
        }

        public static GameObject CreateCoin(Vector3 position, Transform parent = null)
        {
            GameObject coin = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            coin.name = "Coin";
            coin.transform.SetParent(parent, worldPositionStays: false);
            coin.transform.position = position;
            coin.transform.localScale = Vector3.one * 0.6f;

            var sphere = coin.GetComponent<SphereCollider>();
            sphere.isTrigger = true;

            var body = coin.AddComponent<Rigidbody>();
            body.isKinematic = true;
            body.useGravity = false;

            coin.GetComponent<Renderer>().material.color = CoinColor; // URP Lit maps .color to _BaseColor
            coin.AddComponent<Collectible>();
            return coin;
        }

        private void Spawn()
        {
            float h = _config.ArenaHalfSize - 1f;
            var position = new Vector3(Random.Range(-h, h), 0.8f, Random.Range(-h, h));
            CreateCoin(position, transform);
        }
    }
}
```

### `Gameplay/CameraFollow.cs`

Not run — check before use.
```csharp
using UnityEngine;

namespace Game.Gameplay
{
    public sealed class CameraFollow : MonoBehaviour
    {
        [SerializeField] private Transform target;
        [SerializeField] private Vector3 offset = new Vector3(0f, 14f, -10f);
        [SerializeField] private float smoothTime = 0.15f;

        private Vector3 _velocity;

        public void SetTarget(Transform newTarget) => target = newTarget;

        private void LateUpdate()
        {
            if (target == null)
            {
                return;
            }

            Vector3 desired = target.position + offset;
            transform.position = Vector3.SmoothDamp(transform.position, desired, ref _velocity, smoothTime);
            transform.LookAt(target.position);
        }
    }
}
```

### `Gameplay/SampleSceneBuilder.cs`

Not run — check before use.
```csharp
using Game.Core;
using Game.UI;
using UnityEngine;

namespace Game.Gameplay
{
    /// <summary>
    /// Builds the sample from code so the project works from text alone.
    /// When you start real content, replace this with prefabs placed in the scene.
    /// </summary>
    public static class SampleSceneBuilder
    {
        public static void Build(GameConfig config)
        {
            if (Object.FindAnyObjectByType<PlayerController>() != null)
            {
                return; // already built (or placed by hand)
            }

            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Ground";
            float planeScale = config.ArenaHalfSize / 5f; // a Plane is 10 x 10 units
            ground.transform.localScale = new Vector3(planeScale, 1f, planeScale);
            ground.GetComponent<Renderer>().material.color = new Color(0.16f, 0.18f, 0.24f);

            GameObject player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            player.name = "Player";
            player.transform.position = new Vector3(0f, 1f, 0f);
            Object.Destroy(player.GetComponent<CapsuleCollider>()); // CharacterController is the collider
            player.AddComponent<CharacterController>();
            player.AddComponent<PlayerController>();
            player.GetComponent<Renderer>().material.color = new Color(0.35f, 0.75f, 1f);

            new GameObject("Coins").AddComponent<CoinSpawner>();

            Camera camera = Camera.main;
            if (camera == null)
            {
                camera = new GameObject("Main Camera").AddComponent<Camera>();
                camera.tag = "MainCamera";
            }

            CameraFollow follow = camera.GetComponent<CameraFollow>();
            if (follow == null)
            {
                follow = camera.gameObject.AddComponent<CameraFollow>();
            }

            follow.SetTarget(player.transform);
            HudView.Create();
            Services.Get<ScoreService>().ResetRound();
        }
    }
}
```

## Runtime: UI

### `UI/HudView.cs`

Not run — check before use.
```csharp
using Game.Core;
using Game.Gameplay;
using UnityEngine;
using UnityEngine.UI;

namespace Game.UI
{
    /// <summary>Score (top-left) and best (top-right), built in code with uGUI.</summary>
    public sealed class HudView : MonoBehaviour
    {
        private Text _scoreText;
        private Text _bestText;
        private ScoreService _score;

        public static HudView Create()
        {
            var root = new GameObject("HUD");
            var canvas = root.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = root.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.matchWidthOrHeight = 0.5f;

            var hud = root.AddComponent<HudView>();
            hud._scoreText = CreateText(root.transform, "Score", new Vector2(0f, 1f), new Vector2(32f, -24f), TextAnchor.UpperLeft);
            hud._bestText = CreateText(root.transform, "Best", new Vector2(1f, 1f), new Vector2(-32f, -24f), TextAnchor.UpperRight);
            return hud;
        }

        private void Start()
        {
            _score = Services.Get<ScoreService>();
            _score.ScoreChanged += OnScoreChanged;
            OnScoreChanged(_score.Score, _score.Combo);
        }

        private void OnDestroy()
        {
            if (_score != null)
            {
                _score.ScoreChanged -= OnScoreChanged;
            }
        }

        private void OnScoreChanged(int score, int combo)
        {
            _scoreText.text = combo > 1 ? $"Score {score}   x{combo}" : $"Score {score}";
            _bestText.text = $"Best {_score.HighScore}";
        }

        private static Text CreateText(Transform parent, string name, Vector2 anchor, Vector2 offset, TextAnchor alignment)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, worldPositionStays: false);
            var rect = (RectTransform)go.transform;
            rect.anchorMin = anchor;
            rect.anchorMax = anchor;
            rect.pivot = anchor;
            rect.anchoredPosition = offset;
            rect.sizeDelta = new Vector2(700f, 90f);

            var text = go.AddComponent<Text>();
            text.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            text.fontSize = 56;
            text.alignment = alignment;
            text.color = Color.white;
            text.raycastTarget = false;
            return text;
        }
    }
}
```

For real menus, switch to UI Toolkit or uGUI prefabs with TextMeshPro ([[Game UI Implementation in Engines]]).

## Editor scripts

### `Editor/SaveMenu.cs`

Not run — check before use.
```csharp
using System.IO;
using UnityEditor;
using UnityEngine;

namespace Game.Editor
{
    public static class SaveMenu
    {
        private static string SavePath => Path.Combine(Application.persistentDataPath, "save.json");

        [MenuItem("Tools/Game/Open Save Folder")]
        private static void OpenSaveFolder() => EditorUtility.RevealInFinder(SavePath);

        [MenuItem("Tools/Game/Delete Save")]
        private static void DeleteSave()
        {
            if (File.Exists(SavePath) && EditorUtility.DisplayDialog("Delete save", SavePath, "Delete", "Cancel"))
            {
                File.Delete(SavePath);
                Debug.Log("Save deleted.");
            }
        }
    }
}
```

### `Editor/BuildScript.cs`

Not run — check before use.
```csharp
using System;
using System.Linq;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Game.Editor
{
    /// <summary>Batch-mode builds: Unity.exe -batchmode -quit -projectPath . -executeMethod Game.Editor.BuildScript.BuildWindows</summary>
    public static class BuildScript
    {
        [MenuItem("Tools/Game/Build Windows")]
        public static void BuildWindows() => Build(BuildTarget.StandaloneWindows64, "build/Windows/MyUnityGame.exe");

        [MenuItem("Tools/Game/Build WebGL")]
        public static void BuildWebGL() => Build(BuildTarget.WebGL, "build/WebGL");

        private static void Build(BuildTarget target, string locationPath)
        {
            string[] scenes = EditorBuildSettings.scenes.Where(s => s.enabled).Select(s => s.path).ToArray();
            if (scenes.Length == 0)
            {
                Fail("No scenes in the build list. Add Main.unity in File → Build Profiles.");
                return;
            }

            var options = new BuildPlayerOptions
            {
                scenes = scenes,
                locationPathName = locationPath,
                target = target,
                options = BuildOptions.None,
            };

            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary summary = report.summary;
            if (summary.result != BuildResult.Succeeded)
            {
                Fail($"Build {target} failed: {summary.result}, {summary.totalErrors} errors.");
                return;
            }

            Debug.Log($"Build {target} OK: {summary.outputPath} ({summary.totalSize / (1024 * 1024)} MB)");
        }

        private static void Fail(string message)
        {
            Debug.LogError(message);
            if (Application.isBatchMode)
            {
                EditorApplication.Exit(1);
            }
            else
            {
                throw new InvalidOperationException(message);
            }
        }
    }
}
```

## Tests

### `Tests/EditMode/ScoreRulesTests.cs`

Not run — check before use.
```csharp
using Game.Gameplay;
using NUnit.Framework;

namespace Game.Tests
{
    public sealed class ScoreRulesTests
    {
        [Test]
        public void FirstCollect_StartsComboAtOne()
        {
            Assert.AreEqual(1, ScoreRules.NextCombo(0, float.PositiveInfinity));
        }

        [Test]
        public void QuickCollect_RaisesCombo()
        {
            Assert.AreEqual(3, ScoreRules.NextCombo(2, ScoreRules.ComboWindowSeconds - 0.01f));
        }

        [Test]
        public void Combo_IsCapped()
        {
            Assert.AreEqual(ScoreRules.MaxCombo, ScoreRules.NextCombo(ScoreRules.MaxCombo, 0.1f));
        }

        [Test]
        public void SlowCollect_ResetsCombo()
        {
            Assert.AreEqual(1, ScoreRules.NextCombo(4, ScoreRules.ComboWindowSeconds + 0.01f));
        }

        [TestCase(1, 10)]
        [TestCase(3, 30)]
        [TestCase(99, 50)]
        public void CoinValue_ScalesWithCombo(int combo, int expected)
        {
            Assert.AreEqual(expected, ScoreRules.CoinValue(10, combo));
        }
    }
}
```

### `Tests/EditMode/JsonSaveSystemTests.cs`

Not run — check before use.
```csharp
using System.IO;
using Game.Save;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Game.Tests
{
    public sealed class JsonSaveSystemTests
    {
        private string _path;

        [SetUp]
        public void SetUp()
        {
            _path = Path.Combine(Path.GetTempPath(), $"unity_save_test_{System.Guid.NewGuid():N}.json");
        }

        [TearDown]
        public void TearDown()
        {
            foreach (string file in new[] { _path, _path + ".tmp", _path + ".bad" })
            {
                if (File.Exists(file))
                {
                    File.Delete(file);
                }
            }
        }

        [Test]
        public void Load_MissingFile_ReturnsDefaults()
        {
            SaveData data = new JsonSaveSystem(_path).Load();
            Assert.AreEqual(0, data.highScore);
            Assert.AreEqual(SaveData.CurrentVersion, data.version);
        }

        [Test]
        public void SaveThenLoad_RoundTrips()
        {
            var system = new JsonSaveSystem(_path);
            Assert.IsTrue(system.Save(new SaveData { highScore = 42, totalCoins = 7 }));
            Assert.IsTrue(system.Save(new SaveData { highScore = 50, totalCoins = 8 })); // exercises File.Replace

            SaveData loaded = new JsonSaveSystem(_path).Load();
            Assert.AreEqual(50, loaded.highScore);
            Assert.AreEqual(8, loaded.totalCoins);
            Assert.IsFalse(File.Exists(_path + ".tmp"));
        }

        [Test]
        public void Load_CorruptFile_ReturnsDefaultsAndKeepsBackup()
        {
            File.WriteAllText(_path, "{ not json");
            LogAssert.Expect(LogType.Warning, new System.Text.RegularExpressions.Regex("Save unreadable"));

            SaveData data = new JsonSaveSystem(_path).Load();

            Assert.AreEqual(0, data.highScore);
            Assert.IsTrue(File.Exists(_path + ".bad"));
        }
    }
}
```

### `Tests/PlayMode/MemorySaveSystem.cs`

Not run — check before use.
```csharp
using Game.Save;

namespace Game.Tests
{
    /// <summary>In-memory fake so PlayMode tests never touch the real save file.</summary>
    public sealed class MemorySaveSystem : ISaveSystem
    {
        public SaveData Stored { get; private set; } = new SaveData();

        public int SaveCount { get; private set; }

        public SaveData Load() => Stored;

        public bool Save(SaveData data)
        {
            Stored = data;
            SaveCount++;
            return true;
        }

        public void Delete() => Stored = new SaveData();
    }
}
```

### `Tests/PlayMode/CollectibleTests.cs`

Not run — check before use.
```csharp
using System.Collections;
using Game.Core;
using Game.Gameplay;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Game.Tests
{
    public sealed class CollectibleTests
    {
        private ScoreService _score;
        private MemorySaveSystem _save;
        private GameObject _player;

        [SetUp]
        public void SetUp()
        {
            var config = ScriptableObject.CreateInstance<GameConfig>();
            _save = new MemorySaveSystem();
            _score = new ScoreService(config, _save);
            Services.Register(config); // replaces whatever Bootstrapper registered
            Services.Register<Game.Save.ISaveSystem>(_save);
            Services.Register(_score);

            _player = new GameObject("TestPlayer", typeof(CharacterController), typeof(PlayerController));
            _player.transform.position = Vector3.zero;
        }

        [TearDown]
        public void TearDown()
        {
            Object.Destroy(_player);
        }

        [UnityTest]
        public IEnumerator Coin_TouchingPlayer_AddsScoreAndDestroysItself()
        {
            GameObject coin = CoinSpawner.CreateCoin(_player.transform.position);

            yield return new WaitForFixedUpdate();
            yield return new WaitForFixedUpdate();

            Assert.AreEqual(10, _score.Score);
            Assert.IsTrue(coin == null, "coin should be destroyed"); // Unity's == null on destroyed objects
        }

        [UnityTest]
        public IEnumerator HighScore_IsSavedWhenDirty()
        {
            CoinSpawner.CreateCoin(_player.transform.position);
            yield return new WaitForFixedUpdate();
            yield return new WaitForFixedUpdate();

            _score.SaveIfDirty();

            Assert.AreEqual(1, _save.SaveCount);
            Assert.AreEqual(10, _save.Stored.highScore);
        }
    }
}
```

## CI

### `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

env:
  UNITY_LICENSE: ${{ secrets.UNITY_LICENSE }}
  UNITY_EMAIL: ${{ secrets.UNITY_EMAIL }}
  UNITY_PASSWORD: ${{ secrets.UNITY_PASSWORD }}

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          lfs: true

      - uses: actions/cache@v4
        with:
          path: Library
          key: Library-test-${{ hashFiles('Assets/**', 'Packages/**', 'ProjectSettings/**') }}
          restore-keys: Library-test-

      - uses: game-ci/unity-test-runner@v4
        id: tests
        with:
          testMode: All
          githubToken: ${{ secrets.GITHUB_TOKEN }}
          artifactsPath: artifacts

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-results
          path: ${{ steps.tests.outputs.artifactsPath }}

  build:
    needs: test
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        targetPlatform: [StandaloneWindows64, WebGL]
    steps:
      - uses: actions/checkout@v7
        with:
          lfs: true

      - uses: actions/cache@v4
        with:
          path: Library
          key: Library-${{ matrix.targetPlatform }}-${{ hashFiles('Assets/**', 'Packages/**', 'ProjectSettings/**') }}
          restore-keys: Library-${{ matrix.targetPlatform }}-

      - uses: game-ci/unity-builder@v4
        with:
          targetPlatform: ${{ matrix.targetPlatform }}

      - uses: actions/upload-artifact@v4
        with:
          name: build-${{ matrix.targetPlatform }}
          path: build/${{ matrix.targetPlatform }}
```

GameCI reads the editor version from `ProjectSettings/ProjectVersion.txt`. Secrets: for a **Personal** licence add `UNITY_LICENSE` (the full contents of your `.ulf` licence file, on Windows usually under `C:\ProgramData\Unity\`), `UNITY_EMAIL` and `UNITY_PASSWORD` in GitHub → Settings → Secrets and variables → Actions. GameCI warns that passwords with special characters have caused problems. **Pro** licences use `UNITY_SERIAL` instead of `UNITY_LICENSE`. Never commit the `.ulf`.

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

## How to extend

**New service** — write a plain C# class (interface first if you'll fake it in tests), register it in `Bootstrapper.Init`, get it with `Services.Get<T>()` in `Awake`/`Start`. Never call `Get` from a constructor of another service; pass dependencies in.

**New tunable** — add a `[SerializeField]` field + read-only property to `GameConfig`; Unity keeps the old asset values and uses the default for the new field.

**New input action** — open `Assets/InputSystem_Actions.inputactions`, add the action to the `Player` map, save, read it with `InputSystem.actions.FindAction("Player/YourAction")`. Add a fallback in code only if the action must work without the asset.

**New saved field** — add a public field to `SaveData`; for computed values bump `CurrentVersion` and add a `case` in `Migrate`; add an EditMode test that loads an old JSON string.

**Real content** — make prefabs under `Assets/_Project/Prefabs/`, place them in `Main.unity`, and delete `SampleSceneBuilder` (the `FindAnyObjectByType<PlayerController>` guard already skips building when a player exists).

**New feature folder** — `Scripts/Runtime/<Feature>/` inside `Game.Runtime`. Split into its own asmdef only when compile times hurt or you want to enforce a boundary.

## Worked example

**Extend this template with a real feature: achievements with an on-screen toast.** "First coin", "Combo ×5", "1,000 coins total" and similar goals unlock once, are saved, and pop a small toast in the HUD. It's a feature most indie games ship (and Steam, Xbox and mobile stores all have their own achievement APIs to connect later). It follows the template: plain C# service registered in `Bootstrapper`, rules that EditMode tests can check without a scene, a `SaveData` version bump handled in `Migrate`, and UI that only listens to events.

Files touched:

| File | Change |
|---|---|
| `Gameplay/Achievements.cs` | new: definitions + pure `Check` rules |
| `Gameplay/AchievementService.cs` | new: listens to `ScoreService`, unlocks, saves |
| `Save/SaveData.cs`, `Save/JsonSaveSystem.cs` | `CurrentVersion = 2`, `unlocked` array, migration case |
| `Core/Bootstrapper.cs` | register the service |
| `UI/AchievementToast.cs` | new: toast view |
| `Tests/EditMode/AchievementTests.cs` | new |

**Step 1 — definitions and pure rules.** Definitions live in code (an AI can recreate them from text); move them to a ScriptableObject list later if designers need to edit them.

Not run — check before use.
```csharp
using System;
using System.Collections.Generic;

namespace Game.Gameplay
{
    /// <summary>What an achievement rule can see. Plain data so tests build it directly.</summary>
    public readonly struct PlayerStats
    {
        public PlayerStats(int score, int combo, int totalCoins, int highScore)
        {
            Score = score; Combo = combo; TotalCoins = totalCoins; HighScore = highScore;
        }

        public int Score { get; }
        public int Combo { get; }
        public int TotalCoins { get; }
        public int HighScore { get; }
    }

    public sealed class AchievementDef
    {
        public AchievementDef(string id, string title, string description, Func<PlayerStats, bool> isMet)
        {
            Id = id; Title = title; Description = description; IsMet = isMet;
        }

        public string Id { get; }            // stable forever: it's what the save and store APIs use
        public string Title { get; }
        public string Description { get; }
        public Func<PlayerStats, bool> IsMet { get; }
    }

    public static class Achievements
    {
        public static readonly IReadOnlyList<AchievementDef> All = new[]
        {
            new AchievementDef("first_coin", "First!", "Collect your first coin.", s => s.TotalCoins >= 1),
            new AchievementDef("combo_max", "On fire", "Reach the maximum combo.", s => s.Combo >= ScoreRules.MaxCombo),
            new AchievementDef("score_500", "High roller", "Score 500 in one round.", s => s.Score >= 500),
            new AchievementDef("coins_1000", "Hoarder", "Collect 1,000 coins in total.", s => s.TotalCoins >= 1000),
        };

        /// <summary>Ids that are met now and not already unlocked, in definition order.</summary>
        public static List<string> NewlyMet(PlayerStats stats, ICollection<string> alreadyUnlocked)
        {
            var result = new List<string>();
            foreach (AchievementDef def in All)
            {
                if (!alreadyUnlocked.Contains(def.Id) && def.IsMet(stats))
                {
                    result.Add(def.Id);
                }
            }

            return result;
        }
    }
}
```

**Step 2 — save version 2.** `JsonUtility` can't store a `HashSet`, so the save keeps a `string[]` and the service keeps a `HashSet` in memory.

Not run — check before use.
```csharp
// SaveData.cs — changed lines
public const int CurrentVersion = 2;
public string[] unlocked = Array.Empty<string>();   // needs: using System;

// JsonSaveSystem.Migrate — add a case for version 2 (old v1 files load with unlocked == null)
//   case 1:
//       data.unlocked ??= Array.Empty<string>();
//       data.version = 2;
//       goto case 2;   // or loop, matching the template's existing Migrate style
```
Check how the template's `Migrate` steps versions (loop or switch) and follow the same style; the point is that a v1 file must come out with a non-null `unlocked`. Add an EditMode test that loads a v1 JSON string (Step 5).

`ScoreService` needs to expose what the rules read. Rather than editing it heavily, add two read-only members: `public int TotalCoins => _data.totalCoins;` and `public SaveData Data => _data;` (the achievement service writes `unlocked` into the same `SaveData` instance, so one `SaveIfDirty` saves both). Mark the data dirty with a new `public void MarkDirty() => IsDirty = true;`.

**Step 3 — the service.**

Not run — check before use.
```csharp
using System;
using System.Collections.Generic;
using System.Linq;

namespace Game.Gameplay
{
    /// <summary>Unlocks achievements as score changes. Plain C#: no scene needed, easy to test.</summary>
    public sealed class AchievementService
    {
        private readonly ScoreService _score;
        private readonly HashSet<string> _unlocked;

        public AchievementService(ScoreService score)
        {
            _score = score ?? throw new ArgumentNullException(nameof(score));
            _unlocked = new HashSet<string>(score.Data.unlocked ?? Array.Empty<string>(), StringComparer.Ordinal);
            _score.ScoreChanged += OnScoreChanged;
        }

        /// <summary>Raised once per newly unlocked achievement.</summary>
        public event Action<AchievementDef> Unlocked;

        public bool IsUnlocked(string id) => _unlocked.Contains(id);

        public int UnlockedCount => _unlocked.Count;

        private void OnScoreChanged(int score, int combo)
        {
            var stats = new PlayerStats(score, combo, _score.TotalCoins, _score.HighScore);
            List<string> fresh = Achievements.NewlyMet(stats, _unlocked);
            if (fresh.Count == 0)
            {
                return;
            }

            foreach (string id in fresh)
            {
                _unlocked.Add(id);
                Unlocked?.Invoke(Achievements.All.First(a => a.Id == id));
                // Platform hook goes here later, e.g. Steamworks SetAchievement(id) + StoreStats().
            }

            _score.Data.unlocked = _unlocked.OrderBy(x => x, StringComparer.Ordinal).ToArray();
            _score.MarkDirty();   // GameRunner's autosave writes it on its normal interval
        }
    }
}
```
Register it in `Bootstrapper.Init` after `ScoreService`: keep a reference to the score service (`var score = new ScoreService(config, save); Services.Register(score); Services.Register(new AchievementService(score));`).

**Step 4 — toast.** A small `MonoBehaviour` the HUD (or `SampleSceneBuilder`) adds; it queues toasts so two unlocks in one frame both show.

Not run — check before use.
```csharp
using System.Collections;
using System.Collections.Generic;
using Game.Core;
using Game.Gameplay;
using UnityEngine;
using UnityEngine.UI;

namespace Game.UI
{
    public sealed class AchievementToast : MonoBehaviour
    {
        [SerializeField] private Text label;          // assign, or HudView creates one in code like its other text
        [SerializeField] private float showSeconds = 2.5f;

        private readonly Queue<AchievementDef> _queue = new Queue<AchievementDef>();
        private AchievementService _achievements;
        private bool _showing;

        private void Start()
        {
            _achievements = Services.Get<AchievementService>();
            _achievements.Unlocked += Enqueue;
            if (label != null) label.enabled = false;
        }

        private void OnDestroy()
        {
            if (_achievements != null) _achievements.Unlocked -= Enqueue;   // services outlive scenes
        }

        private void Enqueue(AchievementDef def)
        {
            _queue.Enqueue(def);
            if (!_showing) StartCoroutine(ShowQueue());
        }

        private IEnumerator ShowQueue()
        {
            _showing = true;
            while (_queue.Count > 0)
            {
                AchievementDef def = _queue.Dequeue();
                if (label != null)
                {
                    label.text = $"Achievement unlocked: {def.Title}\n{def.Description}";
                    label.enabled = true;
                }
                yield return new WaitForSecondsRealtime(showSeconds);   // still works if the game is paused
                if (label != null) label.enabled = false;
            }
            _showing = false;
        }
    }
}
```
The unsubscribe in `OnDestroy` matters: the service lives for the whole session (it's in the static registry), so a destroyed toast would otherwise keep receiving events and throw `MissingReferenceException`.

**Step 5 — EditMode tests.**

Not run — check before use.
```csharp
using System.Collections.Generic;
using Game.Gameplay;
using Game.Save;
using NUnit.Framework;
using UnityEngine;

namespace Game.Tests.EditMode
{
    public sealed class AchievementTests
    {
        [Test]
        public void FirstCoin_UnlocksOnce()
        {
            var unlocked = new HashSet<string>();
            var stats = new PlayerStats(score: 10, combo: 1, totalCoins: 1, highScore: 10);

            CollectionAssert.AreEqual(new[] { "first_coin" }, Achievements.NewlyMet(stats, unlocked));
            unlocked.Add("first_coin");
            Assert.IsEmpty(Achievements.NewlyMet(stats, unlocked));
        }

        [Test]
        public void SeveralCanUnlockTogether_InDefinitionOrder()
        {
            var stats = new PlayerStats(score: 600, combo: ScoreRules.MaxCombo, totalCoins: 1000, highScore: 600);
            CollectionAssert.AreEqual(
                new[] { "first_coin", "combo_max", "score_500", "coins_1000" },
                Achievements.NewlyMet(stats, new HashSet<string>()));
        }

        [Test]
        public void Ids_AreUniqueAndLowercase()
        {
            var seen = new HashSet<string>();
            foreach (AchievementDef def in Achievements.All)
            {
                Assert.IsTrue(seen.Add(def.Id), $"duplicate id {def.Id}");
                Assert.AreEqual(def.Id.ToLowerInvariant(), def.Id);
            }
        }

        [Test]
        public void Version1Json_GetsEmptyUnlockedArray()
        {
            // Mirrors JsonSaveSystem's migration on a raw v1 string.
            SaveData data = JsonUtility.FromJson<SaveData>("{\"version\":1,\"highScore\":50,\"totalCoins\":3}");
            Assert.AreEqual(1, data.version);
            // After Migrate (call the real one if it's internal/visible to tests):
            data.unlocked ??= System.Array.Empty<string>();
            Assert.IsNotNull(data.unlocked);
        }
    }
}
```
Better still, make `Migrate` `internal` and add `[assembly: InternalsVisibleTo("Game.Tests.EditMode")]` in `Game.Runtime` so the last test calls the real migration, or write the v1 JSON to a temp file and load it through `JsonSaveSystem` as `JsonSaveSystemTests` already does.

**Watch for:** never rename an achievement `Id` after release (saves and store backends key on it); Steam needs the same ids created in Steamworks and `SteamUserStats.StoreStats()` after setting them ([[Publishing Indie Games]]); and toasts must not cover gameplay-critical HUD on small screens ([[Game UI Implementation in Engines]]).

## What great looks like
Added 2026-12-01.

- [ ] Everything game-specific lives under `Assets/_Project` with assembly definitions, so compile times stay short and dependencies are one-way.
- [ ] Input System actions only (no `Input.GetKey`); rebinding persists; gamepad and keyboard both tested.
- [ ] Config in ScriptableObjects, not magic numbers in MonoBehaviours.
- [ ] Saves versioned and written atomically; a corrupt save falls back without a crash.
- [ ] EditMode tests for logic and at least one PlayMode smoke test run in CI batch mode.
- [ ] No per-frame allocations in hot paths (Profiler shows 0 B GC alloc per frame in gameplay).
- [ ] Frame-time budget met on the lowest target device (16.6 ms at 60 fps).
- [ ] Git LFS for binary assets; `.meta` files always committed with their assets.
- [ ] UI scales across aspect ratios; polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], game section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `GameObject.Find` / `FindObjectOfType` in `Update` | Slow, fragile | Cache references; inject via the bootstrap/service locator |
| Legacy Input Manager code | Does not work with the project's Input System setting | Input System actions |
| `public` fields for inspector values | Breaks encapsulation | `[SerializeField] private` |
| Physics in `Update` | Frame-rate dependent | `FixedUpdate` for forces; `Rigidbody.linearVelocity` (Unity 6 name) |
| Old API names (`Rigidbody.velocity`, `FindObjectOfType`) | Obsolete warnings or errors on Unity 6 | `linearVelocity`, `FindFirstObjectByType` / `FindAnyObjectByType` |
| String-based `SendMessage` / `Invoke` | No compile-time checks | C# events or direct calls |
| Editing scenes in parallel without prefabs | Merge conflicts | Prefabs and small scenes |
| Committing `Library/` or missing `.meta` files | Broken projects for others | The `.gitignore` in this template |

## Pitfalls

- **Not committing `.meta` files**, or creating assets outside Unity → broken references (pink materials, missing scripts). Let Unity create metas; commit them with the asset.
- **Library/ in Git** → huge repo and constant conflicts. It's in `.gitignore`.
- **Adding binaries before `git lfs install`** → they go into normal Git history. Fix with `git lfs migrate import` (rewrites history).
- **Disabled domain reload with static state** → values leak between plays. Reset statics in a `SubsystemRegistration` method as `Services` does.
- **Calling `Services.Get` before Bootstrapper ran** (e.g. in an editor script or a static constructor) → `InvalidOperationException`. Get services in `Awake`/`Start`.
- **Disabling project-wide actions** from one component turns input off for everyone. Only disable actions you created.
- **`JsonUtility` can't save dictionaries, properties or polymorphic lists** → use arrays of `[Serializable]` structs, or Newtonsoft (`com.unity.nuget.newtonsoft-json`).
- **Saving only in `OnApplicationQuit`** → lost progress on mobile. Save on pause and periodically.
- **Two Unity instances on one project** (editor open during a batch build) → "Multiple Unity instances cannot open the same project". Close the editor.
- **Tests asmdef missing `UNITY_INCLUDE_TESTS`/`overrideReferences`** → NUnit not found, or tests compiled into player builds.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `The type or namespace name 'InputSystem' could not be found` | `Game.Runtime.asmdef` lacks `Unity.InputSystem` | Add the reference (or the package) |
| `The type or namespace name 'UI' does not exist in 'UnityEngine'` | Missing `UnityEngine.UI` reference or uGUI package | Add both |
| `Service GameConfig is not registered` | Called before `BeforeSceneLoad`, or Bootstrapper failed | Check Console for earlier errors; call from `Start` |
| "You are trying to read Input using the UnityEngine.Input class" | Active Input Handling set to New only, old API used | Use Input System APIs (or set "Both" temporarily) |
| Pink objects | Built-in shader in a URP project | Use URP materials; Render Pipeline Converter for imports |
| `NUnit.Framework` not found in tests | Test asmdef wrong | Copy the asmdef from this note exactly |
| GameCI "No valid license" / activation fails | Secrets missing or wrong licence type | Re-export `.ulf`; Personal needs `UNITY_LICENSE`, Pro needs `UNITY_SERIAL` |
| LFS files are tiny text pointers in CI | `lfs: true` missing on checkout | Add it (as in the workflow) |
| WebGL build shows decompression error on itch.io | Server lacks Brotli/Gzip headers | Turn on Decompression Fallback |

## Checklist

- [ ] Unity 6.3 LTS, URP template, Active Input Handling = Input System.
- [ ] Force Text serialization + Visible Meta Files; `.gitignore` and `.gitattributes` committed before assets.
- [ ] `git lfs install` run; binaries tracked by LFS.
- [ ] All code inside `Assets/_Project/Scripts` asmdefs; Runtime has no Editor references.
- [ ] `GameConfig.asset` exists in `Resources/`; `Main.unity` is the only scene in Build Profiles.
- [ ] EditMode + PlayMode tests pass in Test Runner and in CI.
- [ ] Save survives quit, pause, and a corrupt file.
- [ ] Secrets only in GitHub Secrets; no `.ulf` or keystore in Git.
- [ ] Windows and WebGL artifacts build in CI.

## FAQ

**Which Unity version should I use?**
6.3 LTS for anything shipping within a year; 6.5/6.6 only for a feature you need, accepting more upgrades before 6.7 LTS (Decision guide). Pricing and runtime-fee history: [[Unity 6 Crash Course]].

**Why asmdefs from day one?**
Faster recompiles (only changed assemblies rebuild), and Runtime code physically can't reference Editor code, so player builds don't break late.

**Why a service locator instead of a DI framework?**
It's ~40 lines, has no package dependency and is easy for an AI to recreate. Move to VContainer when you pass ~20 services; keep the interfaces so the switch is mechanical.

**How do I add a feature with saved progress?**
Plain C# service + `Bootstrapper` registration + a `SaveData` field with a version bump and EditMode test — the [[#Worked example]] does this for achievements.

**Do I need Git LFS?**
Yes, for textures, audio, models and other binaries. Run `git lfs install` before the first asset commit; GitHub's free LFS quota is small, so watch it or self-host.

**Can I run tests and builds in CI with a Personal licence?**
Yes, with GameCI and the `UNITY_LICENSE`, `UNITY_EMAIL` and `UNITY_PASSWORD` secrets; Pro uses `UNITY_SERIAL`.

**Why build the sample scene from code?**
So the whole project can be recreated from text with no scene wiring. Replace it with real prefabs when you have art (How to extend).

**Does `File.Replace` work on WebGL?**
**Unverified** — WebGL uses an IndexedDB-backed file system. Test saving on every target platform.

## Unverified / changes fast

- `game-ci/unity-builder@v4` and `game-ci/unity-test-runner@v4` are what GameCI's docs show (2026-11); the builder page notes some options need `@v6`, so a newer major exists. Check before upgrading.
- That Unity 6.3 templates create `Assets/InputSystem_Actions.inputactions` with a `Player/Move` action is from memory; the code falls back if it doesn't.
- `File.Replace` support on every target (WebGL uses an in-memory/IndexedDB file system) is **unverified**; test saving on each platform.
- Exact Unity 6.3 patch version, package versions and whether 6.3 defaults to Force Text/Visible Meta: check in your editor.
- Unity CLI exit code 2 for test failures is from memory.

## Real-world references

- [[Reference Repos - Godot, Unity and Indie Games]] — open-source Unity projects and sample games to compare structure and saving with.
- [[Architecture Case Studies - Games and Roblox]] — how shipped games organise services, data and UI.
- [[Algorithms for Games - Movement, Space and AI]] — movement and spawning techniques used by the sample.
- [[Platform Policies and Guidelines Directory]] — Steam, console and mobile store rules relevant to achievements and releases.
- https://docs.unity3d.com/6000.3/Documentation/Manual/index.html — Unity 6.3 manual (asmdefs, Input System, URP).
- https://github.com/Unity-Technologies/UnityCsReference — Unity's C# engine and editor source, for reading how APIs behave.
- https://game.ci/docs — GameCI docs for test runner and builder.
- https://partner.steamgames.com/doc/features/achievements — Steamworks achievements, for the platform hook in the worked example.

## Sources

- https://game.ci/docs/github/builder — `game-ci/unity-builder@v4` example, Personal secrets `UNITY_LICENSE`/`UNITY_EMAIL`/`UNITY_PASSWORD`, Pro uses `UNITY_SERIAL`, special-character password warning, `@v6` for some options (checked 2026-11).
- https://game.ci/docs/github/test-runner — `game-ci/unity-test-runner@v4`, `testMode: All|PlayMode|EditMode|Standalone`, `githubToken`, `artifactsPath`, `lfs: true` checkout (checked 2026-11).
- https://discussions.unity.com/t/unity-6-5-is-now-available/1723176 — 6.5 is a Supported (not LTS) release heading to 6.7 LTS; Built-in RP deprecated (checked 2026-11).
- [[Unity 6 Crash Course]] — 6.3 LTS as the safe shipping choice, URP-first, asmdef and Enter Play Mode advice (vault, verified 2026-11-27).

## Related

- [[Unity 6 Crash Course]] · [[Orb Rush in Unity 6 and Unreal 5]] · [[Game Engine Picker]]
- [[Save Systems and Settings Menus]] · [[Game UI Implementation in Engines]] · [[Game Programming Patterns]]
- [[Testing in Game Engines]] · [[Game Testing and QA]] · [[Publishing Indie Games]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[Template - Godot 4 Project]] · [[Template - Roblox Rojo Project]]
