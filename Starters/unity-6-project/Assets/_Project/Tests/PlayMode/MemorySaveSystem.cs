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
