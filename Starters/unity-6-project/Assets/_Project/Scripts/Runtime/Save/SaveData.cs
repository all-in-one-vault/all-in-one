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
