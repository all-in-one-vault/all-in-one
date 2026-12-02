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
