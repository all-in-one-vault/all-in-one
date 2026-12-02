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
