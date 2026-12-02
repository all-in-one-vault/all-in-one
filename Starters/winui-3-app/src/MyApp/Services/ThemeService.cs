using Microsoft.UI.Xaml;
using MyApp.Core.Abstractions;

namespace MyApp.Services;

public sealed class ThemeService : IThemeService
{
    private Window? _window;

    public AppTheme Current { get; private set; } = AppTheme.System;

    public void Attach(Window window) => _window = window;

    public void Apply(AppTheme theme)
    {
        Current = theme;
        if (_window?.Content is FrameworkElement root)
        {
            root.RequestedTheme = theme switch
            {
                AppTheme.Light => ElementTheme.Light,
                AppTheme.Dark => ElementTheme.Dark,
                _ => ElementTheme.Default,
            };
        }
        // Caption buttons: the TitleBar control follows the content theme. If yours don't, look up
        // AppWindow.TitleBar.PreferredTheme (unverified API name) or set ButtonForegroundColor.
    }
}
