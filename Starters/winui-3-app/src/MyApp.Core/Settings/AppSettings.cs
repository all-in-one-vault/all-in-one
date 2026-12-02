using MyApp.Core.Abstractions;

namespace MyApp.Core.Settings;

public sealed class AppSettings
{
    public const int CurrentVersion = 1;

    public int Version { get; set; } = CurrentVersion;
    public AppTheme Theme { get; set; } = AppTheme.System;
    public string? DisplayName { get; set; }
    public int WindowWidth { get; set; } = 1100;
    public int WindowHeight { get; set; } = 720;
}
