using System.Windows;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MyTray.Core.Hotkeys;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Views;

namespace MyTray.Shell;

/// <summary>Owns the tray icon, hotkey, main window and the only Quit path.</summary>
public sealed class ShellService(
    IServiceProvider services,
    TrayIconService tray,
    HotkeyService hotkeys,
    SingleInstance instance,
    AppSettings settings,
    UpdateService updates,
    ILogger<ShellService> logger) : IDisposable
{
    private MainWindow? _window;
    private bool _quitting;

    public void Start(string[] args)
    {
        ThemeHelper.Apply(settings.Theme);
        tray.Create(onOpen: ShowMainWindow, onQuit: Quit);

        hotkeys.Pressed += (_, e) => { if (e.Id == AppIdentity.ToggleHotkeyId) ToggleMainWindow(); };
        if (HotkeyGesture.TryParse(settings.ToggleHotkey, out HotkeyGesture? g, out _))
        {
            hotkeys.Register(AppIdentity.ToggleHotkeyId, g.Value);
        }

        instance.ArgumentsReceived += (_, e) => _ = Application.Current.Dispatcher.BeginInvoke(() => HandleActivation(e.Args));
        instance.StartListening();

        if (!args.Contains("--minimized")) ShowMainWindow();
        if (settings.CheckForUpdates) _ = CheckForUpdatesQuietlyAsync();
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Started {Version}", typeof(ShellService).Assembly.GetName().Version);
        }
    }

    public void ShowMainWindow()
    {
        _window ??= services.GetRequiredService<MainWindow>();
        _window.Show();
        if (_window.WindowState == WindowState.Minimized) _window.WindowState = WindowState.Normal;
        _window.Activate();
    }

    private void ToggleMainWindow()
    {
        if (_window is { IsVisible: true, IsActive: true }) _window.Hide();
        else ShowMainWindow();
    }

    private void HandleActivation(IReadOnlyList<string> args)
    {
        // A second launch (Start menu, desktop shortcut) means "show me". Parse deep links here if you add any.
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Activated by second instance with {Count} args", args.Count);
        }
        ShowMainWindow();
    }

    private async Task CheckForUpdatesQuietlyAsync()
    {
        try
        {
            string? version = await updates.CheckAndDownloadAsync();
            if (version is not null) tray.SetToolTip($"{AppIdentity.DisplayName} – update {version} ready");
        }
        catch (Exception ex)   // network errors must never crash a tray app
        {
            logger.LogWarning(ex, "Background update check failed");
        }
    }

    public void Quit()
    {
        if (_quitting) return;
        _quitting = true;
        if (_window is not null) { _window.AllowClose = true; _window.Close(); }
        Dispose();
        Application.Current.Shutdown();
    }

    public void Dispose()
    {
        hotkeys.Dispose();
        tray.Dispose();
    }
}
