namespace MyTray.Shell;

/// <summary>Identifiers that must NEVER change after the first public release.</summary>
public static class AppIdentity
{
    public const string DisplayName = "My Tray";
    public const string InstanceKey = "YourCompany.MyTray";   // mutex + pipe base name
    public const string RunValueName = "YourCompany.MyTray";  // HKCU Run value name
    public const int ToggleHotkeyId = 0x0001;                  // RegisterHotKey id (apps use 0x0000–0xBFFF)
}
