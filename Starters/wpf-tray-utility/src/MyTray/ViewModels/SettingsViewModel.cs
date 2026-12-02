using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyTray.Core.Hotkeys;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Shell;

namespace MyTray.ViewModels;

public sealed partial class SettingsViewModel : ObservableObject
{
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;
    private readonly StartupService _startup;
    private readonly HotkeyService _hotkeys;
    private readonly UpdateService _updates;
    private readonly bool _loading;

    public SettingsViewModel(AppSettings settings, ISettingsStore store, StartupService startup,
                             HotkeyService hotkeys, UpdateService updates)
    {
        _settings = settings;
        _store = store;
        _startup = startup;
        _hotkeys = hotkeys;
        _updates = updates;

        _loading = true;
        StartWithWindows = startup.IsEnabled();   // registry is the truth (user may have changed it)
        ToggleHotkey = settings.ToggleHotkey;
        CheckForUpdates = settings.CheckForUpdates;
        Theme = settings.Theme;
        UpdateStatus = updates.IsInstalled ? "" : "Updates work in the installed app only.";
        _loading = false;
    }

    public IReadOnlyList<string> Themes { get; } = ["System", "Light", "Dark"];
    public string VersionText { get; } = $"Version {typeof(SettingsViewModel).Assembly.GetName().Version?.ToString(3)}";

    [ObservableProperty] public partial bool StartWithWindows { get; set; }
    [ObservableProperty] public partial string ToggleHotkey { get; set; }
    [ObservableProperty] public partial bool CheckForUpdates { get; set; }
    [ObservableProperty] public partial string Theme { get; set; }
    [ObservableProperty] public partial string UpdateStatus { get; set; }

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasHotkeyError))]
    public partial string? HotkeyError { get; set; }
    public bool HasHotkeyError => !string.IsNullOrEmpty(HotkeyError);

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(RestartToUpdateCommand))]
    public partial bool UpdateReady { get; set; }

    partial void OnStartWithWindowsChanged(bool value)
    {
        if (_loading) return;
        _startup.SetEnabled(value);
        _settings.StartWithWindows = value;
        _store.Save(_settings);
    }

    partial void OnCheckForUpdatesChanged(bool value)
    {
        if (_loading) return;
        _settings.CheckForUpdates = value;
        _store.Save(_settings);
    }

    partial void OnThemeChanged(string value)
    {
        if (_loading) return;
        ThemeHelper.Apply(value);
        _settings.Theme = value;
        _store.Save(_settings);
    }

    [RelayCommand]
    private void ApplyHotkey()
    {
        if (!HotkeyGesture.TryParse(ToggleHotkey, out HotkeyGesture? gesture, out string? error))
        {
            HotkeyError = error;
            return;
        }

        HotkeyResult result = _hotkeys.Register(AppIdentity.ToggleHotkeyId, gesture.Value);
        HotkeyError = result switch
        {
            HotkeyResult.Ok => null,
            HotkeyResult.InUse => $"{gesture} is already used by another app. Pick another.",
            _ => $"Windows refused {gesture}.",
        };
        if (result != HotkeyResult.Ok) return;

        ToggleHotkey = gesture.Value.ToString();   // normalised spelling
        _settings.ToggleHotkey = ToggleHotkey;
        _store.Save(_settings);
    }

    [RelayCommand]
    private async Task CheckNowAsync()
    {
        if (!_updates.IsInstalled) return;
        UpdateStatus = "Checking…";
        try
        {
            string? version = await _updates.CheckAndDownloadAsync();
            UpdateReady = _updates.IsUpdateReady;
            UpdateStatus = version is null ? "You're up to date." : $"Version {version} is ready.";
        }
        catch (Exception ex)
        {
            UpdateStatus = $"Couldn't check for updates: {ex.Message}";
        }
    }

    [RelayCommand(CanExecute = nameof(UpdateReady))]
    private void RestartToUpdate() => _updates.ApplyAndRestart();
}
