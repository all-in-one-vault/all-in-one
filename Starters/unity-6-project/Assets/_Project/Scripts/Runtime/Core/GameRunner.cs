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
