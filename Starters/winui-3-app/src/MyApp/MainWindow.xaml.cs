using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Services;
using Windows.Graphics;

namespace MyApp;

public sealed partial class MainWindow : Window
{
    private readonly NavigationService _navigation;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public MainWindow(NavigationService navigation, ThemeService theme, AppSettings settings, ISettingsStore store)
    {
        InitializeComponent();
        _navigation = navigation;
        _settings = settings;
        _store = store;

        // Must be in code (setting it in XAML errors) and in the constructor (avoids a flash of the system bar).
        ExtendsContentIntoTitleBar = true;
        SetTitleBar(AppTitleBar);
        AppWindow.SetIcon("Assets/app.ico");
        AppWindow.Resize(new SizeInt32(settings.WindowWidth, settings.WindowHeight));

        theme.Attach(this);
        theme.Apply(settings.Theme);

        _navigation.Initialize(ContentFrame);
        _navigation.Navigated += SyncSelection;
        _navigation.NavigateTo(PageKeys.Home);

        Closed += (_, _) => SaveWindowSize();
    }

    public void BringToFront()
    {
        AppWindow.Show();
        if (AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Minimized } p) p.Restore();
        Activate();
    }

    private void OnSelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
    {
        if (args.IsSettingsSelected) _navigation.NavigateTo(PageKeys.Settings);
        else if (args.SelectedItem is NavigationViewItem { Tag: string key }) _navigation.NavigateTo(key);
    }

    private void SyncSelection(object? sender, PageNavigatedEventArgs e)
    {
        string key = e.PageKey;
        NavView.SelectedItem = string.Equals(key, PageKeys.Settings, StringComparison.Ordinal)
            ? NavView.SettingsItem
            : NavView.MenuItems.OfType<NavigationViewItem>()
                .FirstOrDefault(i => string.Equals(i.Tag as string, key, StringComparison.Ordinal));
    }

    private void OnBackRequested(TitleBar sender, object args) => _navigation.GoBack();

    private void OnPaneToggleRequested(TitleBar sender, object args) => NavView.IsPaneOpen = !NavView.IsPaneOpen;

    private void SaveWindowSize()
    {
        if (AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Restored })
        {
            // AppWindow.Size is in physical pixels; good enough for a restore on the same monitor.
            _settings.WindowWidth = AppWindow.Size.Width;
            _settings.WindowHeight = AppWindow.Size.Height;
            _store.Save(_settings);
        }
    }
}
