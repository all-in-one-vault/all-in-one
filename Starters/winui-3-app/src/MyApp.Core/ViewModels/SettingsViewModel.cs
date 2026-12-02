using CommunityToolkit.Mvvm.ComponentModel;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;

namespace MyApp.Core.ViewModels;

public sealed partial class SettingsViewModel : ObservableObject
{
    private readonly IThemeService _theme;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public SettingsViewModel(IThemeService theme, AppSettings settings, ISettingsStore store)
    {
        _theme = theme;
        _settings = settings;
        _store = store;
        ThemeIndex = (int)settings.Theme;   // OnThemeIndexChanged sees no change in theme, harmless
    }

    /// <summary>0 = System, 1 = Light, 2 = Dark — matches the RadioButtons order in SettingsPage.xaml.</summary>
    [ObservableProperty] public partial int ThemeIndex { get; set; }

    public string VersionText { get; } =
        $"Version {typeof(SettingsViewModel).Assembly.GetName().Version?.ToString(3) ?? "dev"}";

    partial void OnThemeIndexChanged(int value)
    {
        if (value is < 0 or > 2) return;
        var theme = (AppTheme)value;
        if (theme == _settings.Theme && theme == _theme.Current) return;
        _theme.Apply(theme);
        _settings.Theme = theme;
        _store.Save(_settings);
    }
}
