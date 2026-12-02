namespace MyApp.Core.Settings;

public interface ISettingsStore
{
    AppSettings Load();               // never throws; defaults on missing/corrupt file
    void Save(AppSettings settings);  // atomic temp-file-then-move
}
