using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Core.ViewModels;

namespace MyApp.Core.Tests;

file sealed class FakeNavigation : INavigationService
{
    public List<string> Visited { get; } = [];
    public bool CanGoBack => Visited.Count > 1;
    public bool NavigateTo(string pageKey, object? parameter = null) { Visited.Add(pageKey); return true; }
    public void GoBack() { }
}

file sealed class FakeTheme : IThemeService
{
    public AppTheme Current { get; private set; }
    public int ApplyCount { get; private set; }
    public void Apply(AppTheme theme) { Current = theme; ApplyCount++; }
}

file sealed class MemoryStore : ISettingsStore
{
    public int Saves { get; private set; }
    public AppSettings Load() => new();
    public void Save(AppSettings settings) => Saves++;
}

public sealed class ViewModelTests
{
    [Fact]
    public void Greet_IsDisabledUntilNameEntered_ThenSavesName()
    {
        var store = new MemoryStore();
        var settings = new AppSettings();
        var vm = new HomeViewModel(new FakeNavigation(), settings, store);

        Assert.False(vm.GreetCommand.CanExecute(null));
        vm.Name = "  Sam ";
        Assert.True(vm.GreetCommand.CanExecute(null));

        vm.GreetCommand.Execute(null);

        Assert.Equal("Hello, Sam!", vm.Greeting);
        Assert.Equal("Sam", settings.DisplayName);
        Assert.Single(vm.History);
        Assert.Equal(1, store.Saves);
    }

    [Fact]
    public void OpenSettings_Navigates()
    {
        var nav = new FakeNavigation();
        var vm = new HomeViewModel(nav, new AppSettings(), new MemoryStore());
        vm.OpenSettingsCommand.Execute(null);
        Assert.Equal(new[] { PageKeys.Settings }, nav.Visited);
    }

    [Fact]
    public void ChangingTheme_AppliesAndSaves()
    {
        var theme = new FakeTheme();
        var store = new MemoryStore();
        var settings = new AppSettings { Theme = AppTheme.System };
        var vm = new SettingsViewModel(theme, settings, store);

        vm.ThemeIndex = (int)AppTheme.Dark;

        Assert.Equal(AppTheme.Dark, theme.Current);
        Assert.Equal(AppTheme.Dark, settings.Theme);
        Assert.Equal(1, store.Saves);
    }
}
