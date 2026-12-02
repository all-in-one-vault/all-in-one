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
