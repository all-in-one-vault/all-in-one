using Avalonia;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using HabitTracker.App.ViewModels;
using HabitTracker.App.Views;
using HabitTracker.Core;
using Microsoft.Extensions.DependencyInjection;

namespace HabitTracker.App;

public partial class App : Application
{
    public IServiceProvider Services { get; private set; } = default!;

    public override void Initialize() => AvaloniaXamlLoader.Load(this);

    public override void OnFrameworkInitializationCompleted()
    {
        Services = ConfigureServices(new ServiceCollection()).BuildServiceProvider();

        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            var vm = Services.GetRequiredService<MainWindowViewModel>();
            desktop.MainWindow = new MainWindow { DataContext = vm };
            _ = vm.LoadAsync();
        }

        base.OnFrameworkInitializationCompleted();
    }

    internal static IServiceCollection ConfigureServices(IServiceCollection services) =>
        services
            .AddSingleton<IHabitStore>(_ => new JsonHabitStore(JsonHabitStore.DefaultPath()))
            .AddSingleton(TimeProvider.System)
            .AddTransient<MainWindowViewModel>();
}
