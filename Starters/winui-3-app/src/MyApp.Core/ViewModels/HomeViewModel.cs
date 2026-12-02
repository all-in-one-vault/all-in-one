using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;

namespace MyApp.Core.ViewModels;

public sealed partial class HomeViewModel : ObservableObject
{
    private readonly INavigationService _navigation;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public HomeViewModel(INavigationService navigation, AppSettings settings, ISettingsStore store)
    {
        _navigation = navigation;
        _settings = settings;
        _store = store;
        Name = settings.DisplayName ?? "";
        Greeting = "";
    }

    public ObservableCollection<string> History { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(GreetCommand))]
    public partial string Name { get; set; }

    [ObservableProperty] public partial string Greeting { get; set; }

    private bool CanGreet() => !string.IsNullOrWhiteSpace(Name);

    [RelayCommand(CanExecute = nameof(CanGreet))]
    private void Greet()
    {
        Greeting = $"Hello, {Name.Trim()}!";
        History.Insert(0, Greeting);
        if (History.Count > 10) History.RemoveAt(History.Count - 1);
        _settings.DisplayName = Name.Trim();
        _store.Save(_settings);
    }

    [RelayCommand]
    private void OpenSettings() => _navigation.NavigateTo(PageKeys.Settings);
}
