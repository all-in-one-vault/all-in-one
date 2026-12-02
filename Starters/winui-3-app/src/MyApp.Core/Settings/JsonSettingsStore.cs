using System.Text.Json;

namespace MyApp.Core.Settings;

public sealed class JsonSettingsStore(string path) : ISettingsStore
{
    private readonly Lock _gate = new();

    public AppSettings Load()
    {
        lock (_gate)
        {
            if (!File.Exists(path)) return new AppSettings();
            try
            {
                using FileStream stream = File.OpenRead(path);
                AppSettings s = JsonSerializer.Deserialize(stream, SettingsJsonContext.Default.AppSettings) ?? new AppSettings();
                if (s.Version < AppSettings.CurrentVersion) s.Version = AppSettings.CurrentVersion;   // add migrations here
                return s;
            }
            catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
            {
                try { File.Copy(path, path + ".bad", overwrite: true); } catch (IOException) { }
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
}
