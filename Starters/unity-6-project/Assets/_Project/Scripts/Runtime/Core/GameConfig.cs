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
