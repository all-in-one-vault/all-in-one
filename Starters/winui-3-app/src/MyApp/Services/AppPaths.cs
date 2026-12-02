namespace MyApp.Services;

public static class AppPaths
{
#if PACKAGED
    // Per-package folder; removed on uninstall; roams with Store reinstall rules.
    public static string Root { get; } = Windows.Storage.ApplicationData.Current.LocalFolder.Path;
#else
    // Separate from Velopack's install folder, which is replaced on every update.
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyApp");
#endif
    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
}
