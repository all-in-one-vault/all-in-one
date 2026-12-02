namespace MyTray.Core.Settings;

/// <summary>Everything the user can change. Mutable on purpose: the settings page edits it, the store saves it.</summary>
public sealed class AppSettings
{
    public const int CurrentVersion = 1;

    public int Version { get; set; } = CurrentVersion;
    public bool StartWithWindows { get; set; }               // opt-in, off by default
    public string ToggleHotkey { get; set; } = "Ctrl+Alt+M";
    public bool CheckForUpdates { get; set; } = true;
    public string Theme { get; set; } = "System";             // System | Light | Dark
}
