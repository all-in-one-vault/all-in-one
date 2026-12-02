using Microsoft.UI.Xaml.Controls;
using MyApp.Core.Abstractions;
using MyApp.Views;

namespace MyApp.Services;

public sealed class NavigationService : INavigationService
{
    private static readonly Dictionary<string, Type> Pages = new(StringComparer.Ordinal)
    {
        [PageKeys.Home] = typeof(HomePage),
        [PageKeys.Settings] = typeof(SettingsPage),
    };

    private Frame? _frame;

    public event EventHandler<PageNavigatedEventArgs>? Navigated;

    public void Initialize(Frame frame)
    {
        _frame = frame;
        _frame.Navigated += (_, e) =>
        {
            string? key = Pages.FirstOrDefault(p => p.Value == e.SourcePageType).Key;
            if (key is not null) Navigated?.Invoke(this, new PageNavigatedEventArgs(key));
        };
    }

    public bool CanGoBack => _frame?.CanGoBack ?? false;

    public bool NavigateTo(string pageKey, object? parameter = null)
    {
        if (_frame is null) throw new InvalidOperationException("Call Initialize(frame) first.");
        if (!Pages.TryGetValue(pageKey, out Type? pageType)) throw new ArgumentException($"Unknown page '{pageKey}'", nameof(pageKey));
        if (_frame.Content?.GetType() == pageType) return false;   // already there
        return _frame.Navigate(pageType, parameter);
    }

    public void GoBack()
    {
        if (_frame?.CanGoBack == true) _frame.GoBack();
    }
}

// EventHandler<T> with an EventArgs type: Meziantou MA0046 rejects Action<string> events.
public sealed class PageNavigatedEventArgs(string pageKey) : EventArgs
{
    public string PageKey { get; } = pageKey;
}
