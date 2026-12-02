using MyTray.Core.Settings;

namespace MyTray.Core.Tests;

public sealed class JsonSettingsStoreTests : IDisposable
{
    private readonly string _dir = Path.Combine(Path.GetTempPath(), "MyTrayTests", Guid.NewGuid().ToString("N"));
    private string FilePath => Path.Combine(_dir, "settings.json");

    [Fact]
    public void Load_MissingFile_ReturnsDefaults()
    {
        AppSettings s = new JsonSettingsStore(FilePath).Load();
        Assert.Equal("Ctrl+Alt+M", s.ToggleHotkey);
        Assert.False(s.StartWithWindows);
    }

    [Fact]
    public void SaveThenLoad_RoundTrips()
    {
        var store = new JsonSettingsStore(FilePath);
        store.Save(new AppSettings { StartWithWindows = true, ToggleHotkey = "Ctrl+Shift+K", Theme = "Dark" });

        AppSettings loaded = store.Load();
        Assert.True(loaded.StartWithWindows);
        Assert.Equal("Ctrl+Shift+K", loaded.ToggleHotkey);
        Assert.Equal("Dark", loaded.Theme);
        Assert.False(File.Exists(FilePath + ".tmp"));
    }

    [Fact]
    public void Load_CorruptFile_ReturnsDefaultsAndKeepsCopy()
    {
        Directory.CreateDirectory(_dir);
        File.WriteAllText(FilePath, "{ not json");

        AppSettings s = new JsonSettingsStore(FilePath).Load();

        Assert.Equal(AppSettings.CurrentVersion, s.Version);
        Assert.True(File.Exists(FilePath + ".bad"));
    }

    public void Dispose()
    {
        if (Directory.Exists(_dir)) Directory.Delete(_dir, recursive: true);
    }
}
