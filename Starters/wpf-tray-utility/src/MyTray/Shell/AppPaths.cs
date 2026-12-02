using System.IO;

namespace MyTray.Shell;

public static class AppPaths
{
    // Velopack installs to %LOCALAPPDATA%\YourCompany.MyTray\current\ and replaces 'current' on update.
    // User data lives in a separate folder that updates never touch.
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyTray");

    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
}
