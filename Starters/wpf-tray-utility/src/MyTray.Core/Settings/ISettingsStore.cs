namespace MyTray.Core.Settings;

public interface ISettingsStore
{
    /// <summary>Never throws: a missing or corrupt file gives defaults (and the corrupt file is kept as .bad).</summary>
    AppSettings Load();

    /// <summary>Atomic: writes a temp file, then replaces the real one.</summary>
    void Save(AppSettings settings);
}
