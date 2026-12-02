using System.Text.Json;

namespace MyTray.Core.Settings;

public sealed class JsonSettingsStore(string path) : ISettingsStore
{
    private readonly Lock _gate = new();   // System.Threading.Lock (.NET 9+)

    public AppSettings Load()
    {
        lock (_gate)
        {
            if (!File.Exists(path)) return new AppSettings();
            try
            {
                using FileStream stream = File.OpenRead(path);
                AppSettings settings = JsonSerializer.Deserialize(stream, SettingsJsonContext.Default.AppSettings)
                                       ?? new AppSettings();
                return Migrate(settings);
            }
            catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
            {
                TryKeepBadCopy();
                return new AppSettings();
            }
        }
    }

    public void Save(AppSettings settings)
    {
        ArgumentNullException.ThrowIfNull(settings);
        lock (_gate)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            string temp = path + ".tmp";
            using (FileStream stream = File.Create(temp))
            {
                JsonSerializer.Serialize(stream, settings, SettingsJsonContext.Default.AppSettings);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temp, path, overwrite: true);
        }
    }

    private static AppSettings Migrate(AppSettings s)
    {
        // Add one block per schema change, e.g. if (s.Version < 2) { s.NewThing = ...; s.Version = 2; }
        if (s.Version < AppSettings.CurrentVersion) s.Version = AppSettings.CurrentVersion;
        return s;   // a higher version (user downgraded) is kept as-is; unknown JSON fields are ignored
    }

    private void TryKeepBadCopy()
    {
        try { File.Copy(path, path + ".bad", overwrite: true); }
        catch (IOException) { /* best effort */ }
    }
}
