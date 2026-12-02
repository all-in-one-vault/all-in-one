namespace Game.Save
{
    public interface ISaveSystem
    {
        SaveData Load();

        bool Save(SaveData data);

        void Delete();
    }
}
